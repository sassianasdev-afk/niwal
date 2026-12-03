import barmanModel from "../models/barmanModel.js";
import orderModel from "../models/orderModel.js";
import printerModel from "../models/printerModel.js";
import { buildReceipt, sendToPrinter } from "../utils/escpos.js";

// Network thermal printers always listen on 9100 (ESC/POS raw printing)
const PRINTER_PORT = 9100

const DEFAULTS = {
    ip: process.env.PRINTER_IP || '',
    pdvName: process.env.PDV_NAME || 'EspressoShot',
    wifiCode: process.env.WIFI_CODE || 'ESPRESSO2026',
}

const loadConfig = async () => {
    const stored = await printerModel.findOne({ key: 'default' }).lean()
    return { ...DEFAULTS, ...(stored || {}) }
}

const publicConfig = (config) => ({
    ip: config.ip || '',
    pdvName: config.pdvName || 'EspressoShot',
    wifiCode: config.wifiCode || 'ESPRESSO2026',
})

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
        const { ip, pdvName, wifiCode } = req.body
        const update = {}

        if (ip !== undefined) update.ip = String(ip).trim()
        if (pdvName !== undefined) update.pdvName = String(pdvName).trim() || 'EspressoShot'
        if (wifiCode !== undefined) update.wifiCode = String(wifiCode).trim()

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
        if (!config.ip) {
            return res.json({ success: false, message: "Adresse IP de l'imprimante non configurée" })
        }

        const serveur = await resolveServeur(req)

        const ticket = buildReceipt({
            pdvName: config.pdvName,
            serveur,
            tableNumber: order.tableNumber,
            items: order.items,
            amount: order.amount,
            wifiCode: config.wifiCode,
        })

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
        if (!config.ip) {
            return res.json({ success: false, message: "Adresse IP de l'imprimante non configurée" })
        }

        const serveur = await resolveServeur(req)

        const ticket = buildReceipt({
            pdvName: config.pdvName,
            serveur,
            tableNumber: '-',
            items: [{ name: 'Test imprimante', quantity: 1, price: 0 }],
            amount: 0,
            wifiCode: config.wifiCode,
        })

        await sendToPrinter(config.ip, PRINTER_PORT, ticket)

        res.json({ success: true, message: "Ticket de test envoyé à l'imprimante" })
    } catch (error) {
        console.log(error);
        res.json({ success: false, message: error.message })
    }
}

export { getPrinterConfig, updatePrinterConfig, printOrder, testPrinter }
