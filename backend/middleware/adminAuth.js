import jwt from 'jsonwebtoken'
import { adminJwtSecret } from '../config/jwt.js'

const adminAuth = async (req,res,next) => {
    try {

        const {token} = req.headers
        
        if (!token) {
            return res.json({success:false,message:"Not Authorized Login Again"})
        }
        
        const token_decode = jwt.verify(
            token,
            adminJwtSecret(),
            { algorithms: ['HS256'] }
        );

        if (token_decode.role !== 'admin' || !token_decode.id) {
            return res.json({success:false,message:"Not Authorized Login Again"})
        }

        req.adminId = token_decode.id

        next()

    } catch (error) {
        console.log(error);
        res.json({success:false,message:error.message})
    }
}


export default adminAuth