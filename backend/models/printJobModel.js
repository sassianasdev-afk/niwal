import mongoose from "mongoose";

// A ticket waiting to be collected by the local print agent (cloud backend mode)
const printJobSchema = new mongoose.Schema({
    status: {
        type: String,
        enum: ['pending', 'printing', 'done', 'error'],
        default: 'pending',
    },
    ip: { type: String, default: '' },
    port: { type: Number, default: 9100 },
    payload: { type: Buffer, default: null }, // raw ESC/POS bytes
    source: { type: String, default: '' }, // 'order' | 'test'
    attempts: { type: Number, default: 0 },
    maxAttempts: { type: Number, default: 3 },
    error: { type: String, default: '' },
    printedAt: { type: Date, default: null },
}, { timestamps: true })

printJobSchema.index({ status: 1, createdAt: 1 })

const printJobModel = mongoose.models.printJob || mongoose.model('printJob', printJobSchema);

export default printJobModel;
