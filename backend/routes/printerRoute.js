import express from 'express';
import anyAuth from '../middleware/anyAuth.js';
import { getPrinterConfig, updatePrinterConfig, printOrder, testPrinter } from '../controllers/printerController.js';

const printerRouter = express.Router();

printerRouter.get('/config', anyAuth, getPrinterConfig)
printerRouter.post('/config', anyAuth, updatePrinterConfig)
printerRouter.post('/print', anyAuth, printOrder)
printerRouter.post('/test', anyAuth, testPrinter)

export default printerRouter;
