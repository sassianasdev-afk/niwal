import jwt from 'jsonwebtoken'
import { barmanJwtSecret } from '../config/jwt.js'

const barmanAuth = async (req, res, next) => {
    try {

        const { token } = req.headers

        if (!token) {
            return res.json({ success: false, message: "Not Authorized Login Again" })
        }

        const token_decode = jwt.verify(
            token,
            barmanJwtSecret(),
            { algorithms: ['HS256'] }
        );

        if (token_decode.role !== 'barman' || !token_decode.id) {
            return res.json({ success: false, message: "Not Authorized Login Again" })
        }

        req.barmanId = token_decode.id

        next()

    } catch (error) {
        console.log(error);
        res.json({ success: false, message: error.message })
    }
}

export default barmanAuth
