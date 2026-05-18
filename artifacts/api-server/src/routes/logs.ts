import { Router, type IRouter } from "express";
import { db, logsTable } from "@workspace/db";
import { eq, count, desc } from "drizzle-orm";
import { ListLogsQueryParams, ListLogsResponse } from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/logs", async (req, res): Promise<void> => {
  const params = ListLogsQueryParams.safeParse(req.query);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const { limit = 50, offset = 0, status } = params.data;

  let query = db.select().from(logsTable).$dynamic();
  if (status) {
    query = query.where(eq(logsTable.status, status));
  }

  const [totalResult] = await db
    .select({ count: count() })
    .from(logsTable)
    .where(status ? eq(logsTable.status, status) : undefined);

  const logs = await query
    .orderBy(desc(logsTable.createdAt))
    .limit(limit)
    .offset(offset);

  res.json(
    ListLogsResponse.parse({
      logs: logs.map((l) => ({
        id: l.id,
        userName: l.userName,
        commentText: l.commentText,
        replySent: l.replySent,
        dmSent: l.dmSent,
        status: l.status,
        errorMessage: l.errorMessage,
        createdAt: l.createdAt.toISOString(),
      })),
      total: totalResult?.count ?? 0,
    }),
  );
});

router.delete("/logs", async (_req, res): Promise<void> => {
  await db.delete(logsTable);
  res.sendStatus(204);
});

export default router;
