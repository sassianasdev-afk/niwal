import express from 'express';
import { getAdminInfo, updateAdminInfo } from '../controllers/adminController.js';
import adminAuth from '../middleware/adminAuth.js';

const adminRouter = express.Router();

adminRouter.post('/profile', adminAuth, getAdminInfo)
adminRouter.post('/update', adminAuth, updateAdminInfo)

export default adminRouter;
