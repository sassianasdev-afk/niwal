import express from 'express';
import { placeOrder, allOrders, userOrders, getOrderById, updateStatus } from '../controllers/orderController.js';
import adminAuth from '../middleware/adminAuth.js';
import barmanAuth from '../middleware/barmanAuth.js';
import authUser from '../middleware/auth.js';

const orderRouter = express.Router();

// Admin features
orderRouter.post('/list', adminAuth, allOrders);
orderRouter.post('/status', adminAuth, updateStatus);

// Barman features (orders + caisse only)
orderRouter.post('/barman/list', barmanAuth, allOrders);
orderRouter.post('/barman/status', barmanAuth, updateStatus);

// Public: get order by ID (for order success page)
orderRouter.get('/:orderId', getOrderById);

// Place order (COD only - NO AUTH REQUIRED)
orderRouter.post('/place', placeOrder);

// User orders (requires auth)
orderRouter.post('/userorders', authUser, userOrders);

export default orderRouter;
