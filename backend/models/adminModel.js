import mongoose from "mongoose";

const adminSchema = new mongoose.Schema({
    name: { type: String, required: true, default: 'Admin' },
    email: { type: String, required: true, unique: true },
    password: { type: String, required: true },
}, { timestamps: true })

const adminModel = mongoose.models.admin || mongoose.model('admin', adminSchema);

export default adminModel;
