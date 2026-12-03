import express from 'express';
import anyAuth from '../middleware/anyAuth.js';
import uploadLogo from '../middleware/logoUpload.js';
import {
    getPrinterConfig,
    updatePrinterConfig,
    printOrder,
    testPrinter,
    uploadPrinterLogo,
    resetPrinterLogo,
} from '../controllers/printerController.js';

const printerRouter = express.Router();

printerRouter.get('/config', anyAuth, getPrinterConfig)
printerRouter.post('/config', anyAuth, updatePrinterConfig)
printerRouter.post('/logo', anyAuth, uploadLogo.single('logo'), uploadPrinterLogo)
printerRouter.post('/logo/reset', anyAuth, resetPrinterLogo)
printerRouter.post('/print', anyAuth, printOrder)
printerRouter.post('/test', anyAuth, testPrinter)

export default printerRouter;
