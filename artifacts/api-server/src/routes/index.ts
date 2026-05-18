import { Router, type IRouter } from "express";
import healthRouter from "./health";
import statsRouter from "./stats";
import facebookRouter from "./facebook";
import rulesRouter from "./rules";
import settingsRouter from "./settings";
import logsRouter from "./logs";
import webhookRouter from "./webhook";

const router: IRouter = Router();

router.use(healthRouter);
router.use(statsRouter);
router.use(facebookRouter);
router.use(rulesRouter);
router.use(settingsRouter);
router.use(logsRouter);
router.use(webhookRouter);

export default router;
