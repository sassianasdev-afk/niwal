import express from 'express';
import printAgentAuth from '../middleware/printAgentAuth.js';
import { heartbeat, getJobs, reportJob } from '../controllers/printAgentController.js';

const printAgentRouter = express.Router();

printAgentRouter.use(printAgentAuth);
printAgentRouter.post('/heartbeat', heartbeat);
printAgentRouter.get('/jobs', getJobs);
printAgentRouter.post('/jobs/:id/result', reportJob);

export default printAgentRouter;
