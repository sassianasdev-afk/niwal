import validator from "validator";
import bcrypt from 'bcrypt';
import adminModel from "../models/adminModel.js";

// Get the currently logged-in admin (name / email only)
const getAdminInfo = async (req, res) => {
    try {
        const admin = await adminModel.findById(req.adminId).select('-password')

        if (!admin) {
            return res.json({ success: false, message: "Admin introuvable" })
        }

        res.json({ success: true, admin })
    } catch (error) {
        console.log(error);
        res.json({ success: false, message: error.message })
    }
}

// Update name / email / password WITHOUT asking for the old password
const updateAdminInfo = async (req, res) => {
    try {
        const { name, email, password } = req.body

        const admin = await adminModel.findById(req.adminId)

        if (!admin) {
            return res.json({ success: false, message: "Admin introuvable" })
        }

        if (name !== undefined) {
            const cleanName = String(name).trim()
            if (!cleanName) {
                return res.json({ success: false, message: "Le nom ne peut pas être vide" })
            }
            admin.name = cleanName
        }

        if (email !== undefined) {
            const cleanEmail = String(email).trim()

            if (!validator.isEmail(cleanEmail)) {
                return res.json({ success: false, message: "Veuillez entrer un email valide" })
            }

            if (cleanEmail !== admin.email) {
                const exist = await adminModel.findOne({ email: cleanEmail, _id: { $ne: admin._id } })
                if (exist) {
                    return res.json({ success: false, message: "Cet email est déjà utilisé" })
                }
                admin.email = cleanEmail
            }
        }

        if (password !== undefined && password !== '') {
            if (String(password).length < 8) {
                return res.json({ success: false, message: "Le mot de passe doit contenir au moins 8 caractères" })
            }

            const salt = await bcrypt.genSalt(10)
            admin.password = await bcrypt.hash(String(password), salt)
        }

        await admin.save()

        res.json({
            success: true,
            message: "Informations mises à jour",
            admin: { _id: admin._id, name: admin.name, email: admin.email }
        })

    } catch (error) {
        console.log(error);
        res.json({ success: false, message: error.message })
    }
}

export { getAdminInfo, updateAdminInfo }
