import express from 'express';
import { barmanLogin, addBarman, listBarmans, updateBarman, deleteBarman } from '../controllers/barmanController.js';
import adminAuth from '../middleware/adminAuth.js';

const barmanRouter = express.Router();

// Public: barman login
barmanRouter.post('/login', barmanLogin)

// Admin features: manage barman accounts
barmanRouter.post('/add', adminAuth, addBarman)
barmanRouter.post('/list', adminAuth, listBarmans)
barmanRouter.post('/update', adminAuth, updateBarman)
barmanRouter.post('/delete', adminAuth, deleteBarman)

export default barmanRouter;
