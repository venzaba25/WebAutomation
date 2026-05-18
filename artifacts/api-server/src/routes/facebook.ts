import { Router, type IRouter } from "express";
import { db, facebookPagesTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import {
  ConnectFacebookPageBody,
  ConnectFacebookPageResponse,
  GetFacebookPageResponse,
  GetFacebookPostsResponse,
} from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/facebook/page", async (req, res): Promise<void> => {
  const [page] = await db.select().from(facebookPagesTable).limit(1);
  if (!page) {
    res.status(404).json({ error: "No Facebook page connected" });
    return;
  }
  res.json(
    GetFacebookPageResponse.parse({
      id: page.id,
      pageId: page.pageId,
      pageName: page.pageName,
      pageAccessToken: page.pageAccessToken,
      connectedAt: page.connectedAt.toISOString(),
    }),
  );
});

router.post("/facebook/connect", async (req, res): Promise<void> => {
  const parsed = ConnectFacebookPageBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const { pageId, pageName, pageAccessToken } = parsed.data;

  // Upsert: remove existing, insert new
  await db.delete(facebookPagesTable);
  const [page] = await db
    .insert(facebookPagesTable)
    .values({ pageId, pageName, pageAccessToken })
    .returning();

  res.json(
    ConnectFacebookPageResponse.parse({
      id: page!.id,
      pageId: page!.pageId,
      pageName: page!.pageName,
      pageAccessToken: page!.pageAccessToken,
      connectedAt: page!.connectedAt.toISOString(),
    }),
  );
});

router.post("/facebook/disconnect", async (_req, res): Promise<void> => {
  await db.delete(facebookPagesTable);
  res.json({ success: true });
});

router.get("/facebook/posts", async (req, res): Promise<void> => {
  const [page] = await db.select().from(facebookPagesTable).limit(1);
  if (!page) {
    res.json([]);
    return;
  }

  try {
    const fbRes = await fetch(
      `https://graph.facebook.com/v19.0/${page.pageId}/posts?fields=id,message,created_time,comments.summary(true)&limit=10&access_token=${page.pageAccessToken}`,
    );
    const data = (await fbRes.json()) as {
      data?: Array<{
        id: string;
        message?: string;
        created_time: string;
        comments?: { summary?: { total_count?: number } };
      }>;
    };

    if (!fbRes.ok || !data.data) {
      res.json([]);
      return;
    }

    const posts = data.data.map((p, i) => ({
      id: i + 1,
      postId: p.id,
      message: p.message ?? "(no text)",
      createdTime: p.created_time,
      automationEnabled: true,
      commentCount: p.comments?.summary?.total_count ?? 0,
    }));

    res.json(GetFacebookPostsResponse.parse(posts));
  } catch {
    res.json([]);
  }
});

export default router;
