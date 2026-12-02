import mongoose from "mongoose";

const barmanSchema = new mongoose.Schema({
    name: { type: String, required: true },
    email: { type: String, required: true, unique: true },
    password: { type: String, required: true },
}, { timestamps: true })

const barmanModel = mongoose.models.barman || mongoose.model('barman', barmanSchema);

export default barmanModel;
