import mongoose from "mongoose";

const printerSchema = new mongoose.Schema({
    key: { type: String, default: 'default', unique: true },
    ip: { type: String, default: '' },
    pdvName: { type: String, default: 'EspressoShot' },
    wifiCode: { type: String, default: 'ESPRESSO2026' },
    logo: { type: String, default: '' },
    paperWidth: { type: Number, default: 80 },
}, { timestamps: true })

const printerModel = mongoose.models.printer || mongoose.model('printer', printerSchema);

export default printerModel;
