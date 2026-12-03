import express from 'express';
import { barmanLogin, getBarmanInfo, addBarman, listBarmans, updateBarman, deleteBarman } from '../controllers/barmanController.js';
import adminAuth from '../middleware/adminAuth.js';
import barmanAuth from '../middleware/barmanAuth.js';

const barmanRouter = express.Router();

// Public: barman login
barmanRouter.post('/login', barmanLogin)

// Logged-in barman: own profile (used to show the server name on the ticket)
barmanRouter.post('/me', barmanAuth, getBarmanInfo)

// Admin features: manage barman accounts
barmanRouter.post('/add', adminAuth, addBarman)
barmanRouter.post('/list', adminAuth, listBarmans)
barmanRouter.post('/update', adminAuth, updateBarman)
barmanRouter.post('/delete', adminAuth, deleteBarman)

export default barmanRouter;
