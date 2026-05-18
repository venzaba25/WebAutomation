import { Router, type IRouter } from "express";
import { db, settingsTable, facebookPagesTable, automationRulesTable, processedUsersTable, logsTable } from "@workspace/db";
import { eq, and } from "drizzle-orm";
import { logger } from "../lib/logger";

const router: IRouter = Router();

router.get("/webhook", async (req, res): Promise<void> => {
  const mode = req.query["hub.mode"] as string;
  const token = req.query["hub.verify_token"] as string;
  const challenge = req.query["hub.challenge"] as string;

  const settings = await db.select().from(settingsTable).limit(1);
  const verifyToken = settings[0]?.webhookVerifyToken ?? "my_verify_token";

  if (mode === "subscribe" && token === verifyToken) {
    req.log.info("Webhook verified");
    res.status(200).send(challenge);
    return;
  }
  res.status(403).json({ error: "Verification failed" });
});

router.post("/webhook", async (req, res): Promise<void> => {
  const body = req.body as {
    object?: string;
    entry?: Array<{
      id?: string;
      changes?: Array<{
        value?: {
          item?: string;
          comment_id?: string;
          post_id?: string;
          from?: { id?: string; name?: string };
          message?: string;
        };
        field?: string;
      }>;
    }>;
  };

  // Acknowledge immediately
  res.status(200).json({ status: "ok" });

  if (body.object !== "page") return;

  const settings = await db.select().from(settingsTable).limit(1);
  const s = settings[0];
  if (!s?.automationEnabled) return;

  const [page] = await db.select().from(facebookPagesTable).limit(1);
  if (!page) return;

  const rules = await db
    .select()
    .from(automationRulesTable)
    .where(eq(automationRulesTable.enabled, true));

  for (const entry of body.entry ?? []) {
    for (const change of entry.changes ?? []) {
      if (change.field !== "feed" || change.value?.item !== "comment") continue;

      const { comment_id, post_id, from, message } = change.value ?? {};
      if (!comment_id || !post_id || !from?.id) continue;

      const commenterId = from.id;
      const commenterName = from.name ?? "Unknown";
      const commentText = message ?? "";

      // Find matching rules
      const matchingRules = rules.filter((rule) => {
        if (rule.postId && rule.postId !== post_id) return false;
        if (rule.triggerType === "keyword" && rule.keyword) {
          return commentText.toLowerCase().includes(rule.keyword.toLowerCase());
        }
        return true;
      });

      if (matchingRules.length === 0) continue;

      const rule = matchingRules[0]!;
      let replySent = false;
      let dmSent = false;
      let status = "success";
      let errorMessage: string | null = null;

      // Reply to comment
      if (s.commentReplyEnabled && rule.replyMessage) {
        try {
          const replyRes = await fetch(
            `https://graph.facebook.com/v19.0/${comment_id}/comments`,
            {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                message: rule.replyMessage,
                access_token: page.pageAccessToken,
              }),
            },
          );
          if (replyRes.ok) {
            replySent = true;
          } else {
            const err = await replyRes.text();
            errorMessage = `Comment reply failed: ${err}`;
            status = "failed";
          }
        } catch (e) {
          errorMessage = String(e);
          status = "failed";
        }
      }

      // Send DM (only if first-time commenter)
      if (s.dmEnabled && rule.sendDm && rule.dmMessage) {
        const [existing] = await db
          .select()
          .from(processedUsersTable)
          .where(
            and(
              eq(processedUsersTable.pageId, page.pageId),
              eq(processedUsersTable.commenterId, commenterId),
              eq(processedUsersTable.postId, post_id),
            ),
          );

        if (!existing) {
          const delay = (s.dmDelaySeconds ?? 10) * 1000;
          await new Promise((r) => setTimeout(r, delay));

          try {
            const dmRes = await fetch(
              `https://graph.facebook.com/v19.0/${page.pageId}/messages`,
              {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                  recipient: { id: commenterId },
                  message: { text: rule.dmMessage },
                  messaging_type: "RESPONSE",
                  access_token: page.pageAccessToken,
                }),
              },
            );
            if (dmRes.ok) {
              dmSent = true;
              await db.insert(processedUsersTable).values({
                pageId: page.pageId,
                commenterId,
                postId: post_id,
              });
            } else {
              const err = await dmRes.text();
              if (!errorMessage) errorMessage = `DM failed: ${err}`;
              if (replySent) status = "reply_only";
              else status = "failed";
            }
          } catch (e) {
            if (!errorMessage) errorMessage = String(e);
            if (replySent) status = "reply_only";
            else status = "failed";
          }
        }
      }

      // Log the event
      if (s.enableLogging) {
        await db.insert(logsTable).values({
          pageId: page.pageId,
          userName: commenterName,
          commentText,
          replySent,
          dmSent,
          status,
          errorMessage,
        });
      }

      logger.info({ commenterId, replySent, dmSent, status }, "Webhook event processed");
    }
  }
});

export default router;
