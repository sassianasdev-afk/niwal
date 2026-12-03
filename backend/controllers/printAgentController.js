import printJobModel from "../models/printJobModel.js";
import printAgentModel from "../models/printAgentModel.js";

const AGENT_ONLINE_MS = 30000
const STALE_JOB_MS = 2 * 60 * 1000

// Called by the local agent on every poll so the website knows it is alive
const heartbeat = async (req, res) => {
    try {
        const agent = await printAgentModel.findOneAndUpdate(
            { key: 'default' },
            { $set: { lastSeen: new Date(), host: String(req.body?.host || '') } },
            { new: true, upsert: true, setDefaultsOnInsert: true }
        )

        res.json({ success: true, lastSeen: agent.lastSeen })
    } catch (error) {
        console.log(error);
        res.status(500).json({ success: false, message: error.message })
    }
}

// Return pending tickets and mark them as "printing"
const getJobs = async (req, res) => {
    try {
        // Every poll also acts as a heartbeat (one request instead of two)
        await printAgentModel.findOneAndUpdate(
            { key: 'default' },
            { $set: { lastSeen: new Date(), host: String(req.headers['x-print-agent-host'] || '') } },
            { new: true, upsert: true, setDefaultsOnInsert: true }
        )

        // If an agent crashed while printing, put the job back after 2 minutes.
        // If it already used all its attempts, mark it as failed instead of leaving it stuck.
        const staleBefore = new Date(Date.now() - STALE_JOB_MS)
        await printJobModel.updateMany(
            {
                status: 'printing',
                updatedAt: { $lt: staleBefore },
                $expr: { $lt: ['$attempts', '$maxAttempts'] },
            },
            { $set: { status: 'pending' } }
        )
        await printJobModel.updateMany(
            {
                status: 'printing',
                updatedAt: { $lt: staleBefore },
                $expr: { $gte: ['$attempts', '$maxAttempts'] },
            },
            { $set: { status: 'error', error: 'Agent interrompu' } }
        )

        const jobs = await printJobModel.find({ status: 'pending' }).sort({ createdAt: 1 }).limit(5)

        if (jobs.length > 0) {
            await printJobModel.updateMany(
                { _id: { $in: jobs.map((job) => job._id) } },
                { $set: { status: 'printing' }, $inc: { attempts: 1 } }
            )
        }

        res.json({
            success: true,
            jobs: jobs.map((job) => ({
                id: String(job._id),
                ip: job.ip || '',
                port: job.port || 9100,
                payload: Buffer.isBuffer(job.payload) ? job.payload.toString('base64') : '',
            })),
        })
    } catch (error) {
        console.log(error);
        res.status(500).json({ success: false, message: error.message })
    }
}

// The agent reports whether the ticket was printed
const reportJob = async (req, res) => {
    try {
        const { id } = req.params
        const { success, error } = req.body || {}

        const job = await printJobModel.findById(id)
        if (!job) {
            return res.status(404).json({ success: false, message: "Ticket introuvable" })
        }

        if (success) {
            job.status = 'done'
            job.error = ''
            job.printedAt = new Date()
        } else {
            job.error = String(error || 'Erreur inconnue')
            job.status = job.attempts < job.maxAttempts ? 'pending' : 'error'
        }

        await job.save()
        res.json({ success: true, status: job.status })
    } catch (error) {
        console.log(error);
        res.status(500).json({ success: false, message: error.message })
    }
}

const isAgentOnline = async () => {
    const agent = await printAgentModel.findOne({ key: 'default' }).lean()

    if (!agent?.lastSeen) return false

    return Date.now() - new Date(agent.lastSeen).getTime() < AGENT_ONLINE_MS
}

export { heartbeat, getJobs, reportJob, isAgentOnline }
