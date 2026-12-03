import { v2 as cloudinary } from "cloudinary";
import barmanModel from "../models/barmanModel.js";
import orderModel from "../models/orderModel.js";
import printerModel from "../models/printerModel.js";
import { buildReceipt, sendToPrinter, checkPrinterConnection } from "../utils/escpos.js";
import printJobModel from "../models/printJobModel.js";
import { isAgentOnline } from "./printAgentController.js";

// Network thermal printers always listen on 9100 (ESC/POS raw printing)
const PRINTER_PORT = Number(process.env.PRINTER_PORT) || 9100

// 'direct' = backend and printer on the same network, 'agent' = cloud backend + local agent
// On Vercel a serverless function cannot reach a LAN printer, so default to agent there.
const PRINT_MODE = (process.env.PRINT_MODE || (process.env.VERCEL ? 'agent' : 'direct')).toLowerCase()

const normalizePaperWidth = (value) => (Number(value) === 58 ? 58 : 80)

const DEFAULTS = {
    ip: process.env.PRINTER_IP || '',
    pdvName: process.env.PDV_NAME || 'EspressoShot',
    wifiCode: process.env.WIFI_CODE || 'ESPRESSO2026',
    logo: process.env.PRINTER_LOGO || '',
    paperWidth: normalizePaperWidth(process.env.PRINTER_PAPER_WIDTH || 80),
}

const loadConfig = async () => {
    const stored = await printerModel.findOne({ key: 'default' }).lean()
    return { ...DEFAULTS, ...(stored || {}) }
}

const publicConfig = (config) => ({
    ip: config.ip || '',
    pdvName: config.pdvName || 'EspressoShot',
    wifiCode: config.wifiCode || 'ESPRESSO2026',
    logo: config.logo || '',
    paperWidth: normalizePaperWidth(config.paperWidth),
    mode: PRINT_MODE,
})

// In cloud mode the ticket is stored in Mongo and collected by the local agent
const queueTicket = async (config, payload, source) => {
    return printJobModel.create({
        ip: config.ip,
        port: PRINTER_PORT,
        payload,
        source,
    })
}

// Name printed as "Serveur : ..." – only barmen are considered servers.
const resolveServeur = async (req) => {
    if (req.authRole !== 'barman') return ''

    try {
        const barman = await barmanModel.findById(req.authId).select('name')
        return barman?.name || ''
    } catch {
        return ''
    }
}

const getPrinterConfig = async (req, res) => {
    try {
        const config = await loadConfig()
        res.json({ success: true, config: publicConfig(config) })
    } catch (error) {
        console.log(error);
        res.json({ success: false, message: error.message })
    }
}

const updatePrinterConfig = async (req, res) => {
    try {
        const { ip, pdvName, wifiCode, logo, paperWidth } = req.body
        const update = {}

        if (ip !== undefined) update.ip = String(ip).trim()
        if (pdvName !== undefined) update.pdvName = String(pdvName).trim() || 'EspressoShot'
        if (wifiCode !== undefined) update.wifiCode = String(wifiCode).trim()
        if (logo !== undefined) update.logo = String(logo).trim()
        if (paperWidth !== undefined) update.paperWidth = normalizePaperWidth(paperWidth)

        const config = await printerModel.findOneAndUpdate(
            { key: 'default' },
            { $set: update },
            { new: true, upsert: true, setDefaultsOnInsert: true }
        )

        res.json({
            success: true,
            message: "Paramètres de l'imprimante enregistrés",
            config: publicConfig(config),
        })
    } catch (error) {
        console.log(error);
        res.json({ success: false, message: error.message })
    }
}

const printOrder = async (req, res) => {
    try {
        const { orderId } = req.body

        if (!orderId) {
            return res.json({ success: false, message: "Commande introuvable" })
        }

        const order = await orderModel.findById(orderId)
        if (!order) {
            return res.json({ success: false, message: "Commande introuvable" })
        }

        const config = await loadConfig()
        // In agent mode the IP can come from the agent .env instead of the website
        if (!config.ip && PRINT_MODE !== 'agent') {
            return res.json({ success: false, message: "Adresse IP de l'imprimante non configurée" })
        }

        const serveur = await resolveServeur(req)

        const ticket = await buildReceipt({
            pdvName: config.pdvName,
            serveur,
            tableNumber: order.tableNumber,
            items: order.items,
            amount: order.amount,
            wifiCode: config.wifiCode,
            logoUrl: config.logo,
            paperWidth: config.paperWidth,
            date: order.date,
        })

        if (PRINT_MODE === 'agent') {
            if (!(await isAgentOnline())) {
                return res.json({ success: false, message: "Agent d'impression hors ligne. Vérifiez que le PC du café est allumé." })
            }

            const job = await queueTicket(config, ticket, 'order')
            return res.json({ success: true, message: "Ticket en file d'attente", jobId: String(job._id) })
        }

        await sendToPrinter(config.ip, PRINTER_PORT, ticket)

        res.json({ success: true, message: "Ticket envoyé à l'imprimante" })
    } catch (error) {
        console.log(error);
        res.json({ success: false, message: error.message })
    }
}

const testPrinter = async (req, res) => {
    try {
        const config = await loadConfig()
        // In agent mode the IP can come from the agent .env instead of the website
        if (!config.ip && PRINT_MODE !== 'agent') {
            return res.json({ success: false, message: "Adresse IP de l'imprimante non configurée" })
        }

        const serveur = await resolveServeur(req)

        const ticket = await buildReceipt({
            pdvName: config.pdvName,
            serveur,
            tableNumber: '-',
            items: [{ name: 'Test imprimante', quantity: 1, price: 0 }],
            amount: 0,
            wifiCode: config.wifiCode,
            logoUrl: config.logo,
            paperWidth: config.paperWidth,
            date: Date.now(),
        })

        if (PRINT_MODE === 'agent') {
            if (!(await isAgentOnline())) {
                return res.json({ success: false, message: "Agent d'impression hors ligne. Vérifiez que le PC du café est allumé." })
            }

            const job = await queueTicket(config, ticket, 'test')
            return res.json({ success: true, message: "Ticket de test en file d'attente", jobId: String(job._id) })
        }

        await sendToPrinter(config.ip, PRINTER_PORT, ticket)

        res.json({ success: true, message: "Ticket de test envoyé à l'imprimante" })
    } catch (error) {
        console.log(error);
        res.json({ success: false, message: error.message })
    }
}

// Upload the brand image printed at the top of the ticket (stored on Cloudinary)
const uploadPrinterLogo = async (req, res) => {
    try {
        if (!req.file) {
            return res.json({ success: false, message: "Veuillez choisir une image" })
        }

        if (!req.file.mimetype?.startsWith('image/')) {
            return res.json({ success: false, message: "Le fichier doit être une image" })
        }

        const dataUri = `data:${req.file.mimetype};base64,${req.file.buffer.toString('base64')}`

        const result = await cloudinary.uploader.upload(dataUri, {
            resource_type: 'image',
            folder: 'niwal/printer',
            format: 'png', // ESC/POS raster needs a PNG, convert JPG/WebP automatically
        })

        const config = await printerModel.findOneAndUpdate(
            { key: 'default' },
            { $set: { logo: result.secure_url } },
            { new: true, upsert: true, setDefaultsOnInsert: true }
        )

        res.json({
            success: true,
            message: "Logo du ticket mis à jour",
            config: publicConfig(config),
        })
    } catch (error) {
        console.log(error);
        res.json({ success: false, message: error.message })
    }
}

// Remove the uploaded logo and go back to the local default image
const resetPrinterLogo = async (req, res) => {
    try {
        const config = await printerModel.findOneAndUpdate(
            { key: 'default' },
            { $set: { logo: '' } },
            { new: true, upsert: true, setDefaultsOnInsert: true }
        )

        res.json({
            success: true,
            message: "Logo par défaut rétabli",
            config: publicConfig(config),
        })
    } catch (error) {
        console.log(error);
        res.json({ success: false, message: error.message })
    }
}

// Used by the UI to know whether the agent printed the ticket or failed
const getJobStatus = async (req, res) => {
    try {
        const job = await printJobModel.findById(req.params.id)
        if (!job) {
            return res.json({ success: false, message: "Ticket introuvable" })
        }

        res.json({
            success: true,
            status: job.status,
            error: job.error || '',
        })
    } catch (error) {
        console.log(error);
        res.json({ success: false, message: error.message })
    }
}

// Quick network check: only tries to open the raw printing port (9100)
const checkPrinter = async (req, res) => {
    try {
        const config = await loadConfig()

        if (PRINT_MODE === 'agent') {
            const online = await isAgentOnline()

            return res.json({
                success: online,
                mode: 'agent',
                message: online
                    ? "Agent d'impression en ligne"
                    : "Agent d'impression hors ligne. Vérifiez que le PC du café est allumé et que l'agent tourne.",
            })
        }

        if (!config.ip) {
            return res.json({ success: false, message: "Adresse IP de l'imprimante non configurée" })
        }

        await checkPrinterConnection(config.ip, PRINTER_PORT)

        res.json({
            success: true,
            mode: 'direct',
            message: `Imprimante joignable sur ${config.ip}:${PRINTER_PORT}`,
        })
    } catch (error) {
        console.log(error);
        res.json({ success: false, message: error.message })
    }
}

export { getPrinterConfig, updatePrinterConfig, printOrder, testPrinter, uploadPrinterLogo, resetPrinterLogo, checkPrinter, getJobStatus }
