import jwt from 'jsonwebtoken'
import { adminJwtSecret, barmanJwtSecret } from '../config/jwt.js'

// Accept either an admin token or a barman token (used by the printer routes,
// because both the admin panel and the barman app can print receipts).
const anyAuth = (req, res, next) => {
    const { token } = req.headers

    if (!token) {
        return res.json({ success: false, message: "Not Authorized Login Again" })
    }

    try {
        const decoded = jwt.verify(token, adminJwtSecret(), { algorithms: ['HS256'] })
        if (decoded.role === 'admin' && decoded.id) {
            req.authRole = 'admin'
            req.authId = decoded.id
            return next()
        }
    } catch {
        // Not an admin token, try the barman secret below
    }

    try {
        const decoded = jwt.verify(token, barmanJwtSecret(), { algorithms: ['HS256'] })
        if (decoded.role === 'barman' && decoded.id) {
            req.authRole = 'barman'
            req.authId = decoded.id
            return next()
        }
    } catch {
        // Invalid for both secrets
    }

    return res.json({ success: false, message: "Not Authorized Login Again" })
}

export default anyAuth
