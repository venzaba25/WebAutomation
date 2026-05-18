import { Router, type IRouter } from "express";
import OpenAI from "openai";
import { SuggestReplyBody } from "@workspace/api-zod";

const router: IRouter = Router();

function getOpenAIClient(): OpenAI {
  // Replit AI Integrations proxy (local dev on Replit)
  if (
    process.env.AI_INTEGRATIONS_OPENAI_BASE_URL &&
    process.env.AI_INTEGRATIONS_OPENAI_API_KEY
  ) {
    return new OpenAI({
      baseURL: process.env.AI_INTEGRATIONS_OPENAI_BASE_URL,
      apiKey: process.env.AI_INTEGRATIONS_OPENAI_API_KEY,
    });
  }
  // Standard OpenAI API key (Vercel / production)
  if (process.env.OPENAI_API_KEY) {
    return new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
  }
  throw new Error(
    "No OpenAI credentials configured. Set OPENAI_API_KEY or AI_INTEGRATIONS_OPENAI_* env vars.",
  );
}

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
    const openai = getOpenAIClient();
    const completion = await openai.chat.completions.create({
      model: "gpt-4o-mini",
      max_tokens: 512,
      messages: [{ role: "user", content: prompt }],
    });

    const content = completion.choices[0]?.message?.content ?? "{}";

    let suggestion: { replyMessage?: string; dmMessage?: string };
    try {
      suggestion = JSON.parse(content) as { replyMessage?: string; dmMessage?: string };
    } catch {
      const match = content.match(/\{[\s\S]*\}/);
      suggestion = match
        ? (JSON.parse(match[0]) as { replyMessage?: string; dmMessage?: string })
        : {};
    }

    res.json({
      replyMessage:
        suggestion.replyMessage ??
        "Thanks for your comment! We will get back to you soon.",
      dmMessage:
        suggestion.dmMessage ??
        "Hi! Thanks for reaching out. We will send you more details shortly.",
    });
  } catch (err) {
    req.log.error({ err }, "AI suggestion failed");
    res.status(500).json({ error: "Failed to generate AI suggestion" });
  }
});

export default router;
