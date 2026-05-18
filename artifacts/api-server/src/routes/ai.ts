import { Router, type IRouter } from "express";
import { openai } from "@workspace/integrations-openai-ai-server";
import { SuggestReplyBody } from "@workspace/api-zod";

const router: IRouter = Router();

router.post("/ai/suggest-reply", async (req, res): Promise<void> => {
  const parsed = SuggestReplyBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const { commentText, triggerType, keyword, pageName, sendDm } = parsed.data;

  const context = [
    pageName ? `Facebook Page: ${pageName}` : null,
    triggerType === "keyword" && keyword
      ? `This rule is triggered when a comment contains the keyword: "${keyword}"`
      : `This rule applies to all comments`,
    sendDm ? `A Messenger DM will also be sent to the commenter.` : null,
  ]
    .filter(Boolean)
    .join("\n");

  const prompt = `You are a social media manager for a Facebook page. A user left the following comment:

"${commentText}"

Context:
${context}

Generate two short, friendly, and professional responses:
1. A PUBLIC reply to post under their comment (1-2 sentences, warm but professional)
2. A PRIVATE Messenger DM to send them (2-3 sentences, more detailed and helpful)

Respond ONLY with valid JSON in this exact format:
{
  "replyMessage": "...",
  "dmMessage": "..."
}`;

  try {
    const completion = await openai.chat.completions.create({
      model: "gpt-5-mini",
      max_completion_tokens: 512,
      messages: [{ role: "user", content: prompt }],
    });

    const content = completion.choices[0]?.message?.content ?? "{}";

    let parsed: { replyMessage?: string; dmMessage?: string };
    try {
      parsed = JSON.parse(content) as { replyMessage?: string; dmMessage?: string };
    } catch {
      // Try to extract JSON from the response if it has extra text
      const match = content.match(/\{[\s\S]*\}/);
      parsed = match ? (JSON.parse(match[0]) as { replyMessage?: string; dmMessage?: string }) : {};
    }

    res.json({
      replyMessage: parsed.replyMessage ?? "Thanks for your comment! We will get back to you soon.",
      dmMessage:
        parsed.dmMessage ??
        "Hi! Thanks for reaching out. We will send you more details shortly.",
    });
  } catch (err) {
    req.log.error({ err }, "AI suggestion failed");
    res.status(500).json({ error: "Failed to generate AI suggestion" });
  }
});

export default router;
