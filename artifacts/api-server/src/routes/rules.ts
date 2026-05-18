import { Router, type IRouter } from "express";
import { db, automationRulesTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import {
  ListRulesResponse,
  CreateRuleBody,
  GetRuleParams,
  GetRuleResponse,
  UpdateRuleParams,
  UpdateRuleBody,
  UpdateRuleResponse,
  DeleteRuleParams,
  ToggleRuleParams,
  ToggleRuleBody,
  ToggleRuleResponse,
} from "@workspace/api-zod";

const router: IRouter = Router();

function parseId(raw: string | string[]): number {
  const str = Array.isArray(raw) ? raw[0] : raw;
  return parseInt(str ?? "", 10);
}

router.get("/rules", async (_req, res): Promise<void> => {
  const rules = await db.select().from(automationRulesTable).orderBy(automationRulesTable.createdAt);
  res.json(
    ListRulesResponse.parse(
      rules.map((r) => ({
        ...r,
        createdAt: r.createdAt.toISOString(),
      })),
    ),
  );
});

router.post("/rules", async (req, res): Promise<void> => {
  const parsed = CreateRuleBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const [rule] = await db.insert(automationRulesTable).values(parsed.data).returning();
  res.status(201).json(
    GetRuleResponse.parse({
      ...rule,
      createdAt: rule!.createdAt.toISOString(),
    }),
  );
});

router.get("/rules/:id", async (req, res): Promise<void> => {
  const params = GetRuleParams.safeParse({ id: parseId(req.params.id) });
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const [rule] = await db.select().from(automationRulesTable).where(eq(automationRulesTable.id, params.data.id));
  if (!rule) {
    res.status(404).json({ error: "Rule not found" });
    return;
  }
  res.json(GetRuleResponse.parse({ ...rule, createdAt: rule.createdAt.toISOString() }));
});

router.patch("/rules/:id", async (req, res): Promise<void> => {
  const params = UpdateRuleParams.safeParse({ id: parseId(req.params.id) });
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const body = UpdateRuleBody.safeParse(req.body);
  if (!body.success) {
    res.status(400).json({ error: body.error.message });
    return;
  }
  const [rule] = await db
    .update(automationRulesTable)
    .set(body.data)
    .where(eq(automationRulesTable.id, params.data.id))
    .returning();
  if (!rule) {
    res.status(404).json({ error: "Rule not found" });
    return;
  }
  res.json(UpdateRuleResponse.parse({ ...rule, createdAt: rule.createdAt.toISOString() }));
});

router.delete("/rules/:id", async (req, res): Promise<void> => {
  const params = DeleteRuleParams.safeParse({ id: parseId(req.params.id) });
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const [rule] = await db.delete(automationRulesTable).where(eq(automationRulesTable.id, params.data.id)).returning();
  if (!rule) {
    res.status(404).json({ error: "Rule not found" });
    return;
  }
  res.sendStatus(204);
});

router.patch("/rules/:id/toggle", async (req, res): Promise<void> => {
  const params = ToggleRuleParams.safeParse({ id: parseId(req.params.id) });
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const body = ToggleRuleBody.safeParse(req.body);
  if (!body.success) {
    res.status(400).json({ error: body.error.message });
    return;
  }
  const [rule] = await db
    .update(automationRulesTable)
    .set({ enabled: body.data.enabled })
    .where(eq(automationRulesTable.id, params.data.id))
    .returning();
  if (!rule) {
    res.status(404).json({ error: "Rule not found" });
    return;
  }
  res.json(ToggleRuleResponse.parse({ ...rule, createdAt: rule.createdAt.toISOString() }));
});

export default router;
