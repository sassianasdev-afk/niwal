import validator from "validator";
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken'
import { adminJwtSecret } from '../config/jwt.js'
import userModel from "../models/userModel.js";
import adminModel from "../models/adminModel.js";

const createToken = (id) => {
    return jwt.sign({ id }, process.env.JWT_SECRET)
}

//route for user login
const loginUser = async (req, res) => {

    try {
        const { email, password } = req.body;

        const user = await userModel.findOne({ email });

        if (!user) {
            return res.json({ success: false, message: "L'utilisateur n'existe pas" })
        }

        const isMatch = await bcrypt.compare(password, user.password)

        if (isMatch) {

            const token = createToken(user._id)
            res.json({ success: true, token })
        }
        else {
            res.json({ success: false, message: "Identifiants invalides" })
        }

    } catch (error) {
        console.log(error);
        res.json({ success: false, message: error.message })
    }

}

// route for user register
const registerUser = async (req, res) => {

    try {

        const { name, email, password } = req.body;

        // check user already exist or not

        const exist = await userModel.findOne({ email });
        if (exist) {
            return res.json({ success: false, message:  "L'utilisateur existe déjà" })

        }

        // validating email format & strong password

        if (!validator.isEmail(email)) {
            return res.json({ success: false, message: "Veuillez entrer un email valide" })
        }

        if (password.length < 8) {
            return res.json({ success: false, message: "Veuillez entrer un mot de passe sécurisé" })
        }

        // hashingpassword

        const salt = await bcrypt.genSalt(10)
        const hashedPassword = await bcrypt.hash(password, salt)

        const newUser = new userModel({
            name,
            email,
            password: hashedPassword
        })

        const user = await newUser.save()

        const token = createToken(user._id)

        res.json({ success: true, token })

    } catch (error) {
        console.log(error);
        res.json({ success: false, message: error.message })

    }
}

// route for admin login
const adminLogin = async (req, res) => {
    try {

        const { email, password } = req.body

        if (!email || !password) {
            return res.json({ success: false, message: "Identifiants invalides" })
        }

        let admin = await adminModel.findOne({ email })

        // First login with the credentials from .env: create the admin account
        // in the database so it can be updated later from the profile page.
        if (!admin) {
            const isEnvAdmin = email === process.env.ADMIN_EMAIL && password === process.env.ADMIN_PASSWORD

            if (isEnvAdmin) {
                const adminCount = await adminModel.countDocuments()

                if (adminCount === 0) {
                    const salt = await bcrypt.genSalt(10)
                    const hashedPassword = await bcrypt.hash(password, salt)

                    admin = await adminModel.create({
                        name: 'Admin',
                        email,
                        password: hashedPassword
                    })
                }
            }
        }

        if (!admin) {
            return res.json({ success: false, message: "Identifiants invalides" })
        }

        const isMatch = await bcrypt.compare(password, admin.password)

        if (!isMatch) {
            return res.json({ success: false, message: "Identifiants invalides" })
        }

        const token = jwt.sign(
            { id: admin._id, role: 'admin' },
            adminJwtSecret(),
            {
                expiresIn : '7d',
                algorithm: 'HS256'
            }
        );

        res.json({ success: true, token })

    } catch (error) {
        console.log(error);
        res.json({ success: false, message: error.message })
    }

}


export { loginUser, registerUser, adminLogin }