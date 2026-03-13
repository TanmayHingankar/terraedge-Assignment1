import { Router, type IRouter } from "express";
import healthRouter from "./health.js";
import companiesRouter from "./companies.js";
import workflowsRouter from "./workflows.js";
import agentsRouter from "./agents.js";
import reportsRouter from "./reports.js";

const router: IRouter = Router();

router.use(healthRouter);
router.use("/companies", companiesRouter);
router.use("/workflows", workflowsRouter);
router.use("/agents", agentsRouter);
router.use("/reports", reportsRouter);

export default router;
