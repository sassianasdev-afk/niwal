const printAgentAuth = (req, res, next) => {
    const expected = process.env.PRINT_AGENT_KEY

    if (!expected) {
        return res.status(500).json({
            success: false,
            message: "PRINT_AGENT_KEY n'est pas configurée sur le serveur",
        })
    }

    const provided = req.headers['x-print-agent-key'] || req.query.key

    if (!provided || provided !== expected) {
        return res.status(401).json({
            success: false,
            message: "Clé de l'agent d'impression invalide",
        })
    }

    next()
}

export default printAgentAuth
