import mongoose from "mongoose";

// Heartbeat of the print agent running on the cafe PC
const printAgentSchema = new mongoose.Schema({
    key: { type: String, default: 'default', unique: true },
    lastSeen: { type: Date, default: null },
    host: { type: String, default: '' },
}, { timestamps: true })

const printAgentModel = mongoose.models.printAgent || mongoose.model('printAgent', printAgentSchema);

export default printAgentModel;
