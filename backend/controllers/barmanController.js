import validator from "validator";
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken'
import { barmanJwtSecret } from '../config/jwt.js'
import barmanModel from "../models/barmanModel.js";

// route for barman login
const barmanLogin = async (req, res) => {
    try {

        const { email, password } = req.body

        const barman = await barmanModel.findOne({ email })

        if (!barman) {
            return res.json({ success: false, message: "L'utilisateur n'existe pas" })
        }

        const isMatch = await bcrypt.compare(password, barman.password)

        if (isMatch) {
            const token = jwt.sign(
                { id: barman._id, role: 'barman' },
                barmanJwtSecret(),
                {
                    expiresIn: '7d',
                    algorithm: 'HS256'
                }
            )

            return res.json({ success: true, token })
        }

        res.json({ success: false, message: "Identifiants invalides" })

    } catch (error) {
        console.log(error);
        res.json({ success: false, message: error.message })
    }
}

// route for admin to create a barman account
const addBarman = async (req, res) => {
    try {

        const { name, email, password } = req.body

        if (!name || !email || !password) {
            return res.json({ success: false, message: "Veuillez remplir tous les champs" })
        }

        const exist = await barmanModel.findOne({ email });
        if (exist) {
            return res.json({ success: false, message: "Un barman avec cet email existe déjà" })
        }

        if (!validator.isEmail(email)) {
            return res.json({ success: false, message: "Veuillez entrer un email valide" })
        }

        if (password.length < 8) {
            return res.json({ success: false, message: "Veuillez entrer un mot de passe sécurisé (8 caractères minimum)" })
        }

        const salt = await bcrypt.genSalt(10)
        const hashedPassword = await bcrypt.hash(password, salt)

        const newBarman = new barmanModel({
            name,
            email,
            password: hashedPassword
        })

        const barman = await newBarman.save()

        res.json({
            success: true,
            message: "Barman créé avec succès",
            barman: { _id: barman._id, name: barman.name, email: barman.email }
        })

    } catch (error) {
        console.log(error);
        res.json({ success: false, message: error.message })
    }
}

// route for a logged-in barman to get their own info
const getBarmanInfo = async (req, res) => {
    try {
        const barman = await barmanModel.findById(req.barmanId).select('-password')

        if (!barman) {
            return res.json({ success: false, message: "Barman introuvable" })
        }

        res.json({ success: true, barman })
    } catch (error) {
        console.log(error);
        res.json({ success: false, message: error.message })
    }
}

// route for admin to list barmen
const listBarmans = async (req, res) => {
    try {
        const barmans = await barmanModel.find({}).select('-password').sort({ createdAt: -1 })
        res.json({ success: true, barmans })
    } catch (error) {
        console.log(error);
        res.json({ success: false, message: error.message })
    }
}

// route for admin to update a barman account (no old password required)
const updateBarman = async (req, res) => {
    try {

        const { id, name, email, password } = req.body

        if (!id) {
            return res.json({ success: false, message: "Barman introuvable" })
        }

        const barman = await barmanModel.findById(id)
        if (!barman) {
            return res.json({ success: false, message: "Barman introuvable" })
        }

        if (name !== undefined) {
            const cleanName = String(name).trim()
            if (!cleanName) {
                return res.json({ success: false, message: "Le nom ne peut pas être vide" })
            }
            barman.name = cleanName
        }

        if (email !== undefined) {
            const cleanEmail = String(email).trim()

            if (!validator.isEmail(cleanEmail)) {
                return res.json({ success: false, message: "Veuillez entrer un email valide" })
            }

            if (cleanEmail !== barman.email) {
                const exist = await barmanModel.findOne({ email: cleanEmail, _id: { $ne: barman._id } })
                if (exist) {
                    return res.json({ success: false, message: "Un barman avec cet email existe déjà" })
                }
                barman.email = cleanEmail
            }
        }

        if (password !== undefined && password !== '') {
            if (String(password).length < 8) {
                return res.json({ success: false, message: "Le mot de passe doit contenir au moins 8 caractères" })
            }

            const salt = await bcrypt.genSalt(10)
            barman.password = await bcrypt.hash(String(password), salt)
        }

        await barman.save()

        res.json({
            success: true,
            message: "Barman mis à jour",
            barman: { _id: barman._id, name: barman.name, email: barman.email }
        })

    } catch (error) {
        console.log(error);
        res.json({ success: false, message: error.message })
    }
}

// route for admin to delete a barman account
const deleteBarman = async (req, res) => {
    try {

        const { id } = req.body

        if (!id) {
            return res.json({ success: false, message: "Barman introuvable" })
        }

        const barman = await barmanModel.findById(id)
        if (!barman) {
            return res.json({ success: false, message: "Barman introuvable" })
        }

        await barmanModel.findByIdAndDelete(id)

        res.json({ success: true, message: "Barman supprimé" })

    } catch (error) {
        console.log(error);
        res.json({ success: false, message: error.message })
    }
}

export { barmanLogin, getBarmanInfo, addBarman, listBarmans, updateBarman, deleteBarman }
