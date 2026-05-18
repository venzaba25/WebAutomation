import { Router, type IRouter } from "express";
import { db, settingsTable, logsTable, automationRulesTable } from "@workspace/db";
import { count, eq } from "drizzle-orm";
import { GetStatsResponse } from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/stats", async (req, res): Promise<void> => {
  const [totalComments] = await db.select({ count: count() }).from(logsTable);
  const [totalDms] = await db.select({ count: count() }).from(logsTable).where(eq(logsTable.dmSent, true));
  const [activeRules] = await db.select({ count: count() }).from(automationRulesTable).where(eq(automationRulesTable.enabled, true));
  const [failedRequests] = await db.select({ count: count() }).from(logsTable).where(eq(logsTable.status, "failed"));

  const settings = await db.select().from(settingsTable).limit(1);
  const automationEnabled = settings[0]?.automationEnabled ?? false;

  const recentActivity = await db
    .select()
    .from(logsTable)
    .orderBy(logsTable.createdAt)
    .limit(5);

  const response = {
    totalComments: totalComments?.count ?? 0,
    totalDmsSent: totalDms?.count ?? 0,
    activeRules: activeRules?.count ?? 0,
    failedRequests: failedRequests?.count ?? 0,
    automationEnabled,
    recentActivity: recentActivity.map((l) => ({
      id: l.id,
      userName: l.userName,
      commentText: l.commentText,
      replySent: l.replySent,
      dmSent: l.dmSent,
      status: l.status,
      errorMessage: l.errorMessage,
      createdAt: l.createdAt.toISOString(),
    })),
  };

  res.json(GetStatsResponse.parse(response));
});

export default router;
