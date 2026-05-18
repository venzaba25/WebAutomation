import { pgTable, text, serial, boolean, integer, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const settingsTable = pgTable("settings", {
  id: serial("id").primaryKey(),
  automationEnabled: boolean("automation_enabled").notNull().default(false),
  commentReplyEnabled: boolean("comment_reply_enabled").notNull().default(true),
  dmEnabled: boolean("dm_enabled").notNull().default(true),
  dmDelaySeconds: integer("dm_delay_seconds").notNull().default(10),
  enableLogging: boolean("enable_logging").notNull().default(true),
  retryFailedRequests: boolean("retry_failed_requests").notNull().default(true),
  webhookVerifyToken: text("webhook_verify_token").notNull().default("my_verify_token"),
  defaultReplyMessage: text("default_reply_message"),
  defaultDmMessage: text("default_dm_message"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
});

export const insertSettingsSchema = createInsertSchema(settingsTable).omit({ id: true, createdAt: true, updatedAt: true });
export type InsertSettings = z.infer<typeof insertSettingsSchema>;
export type Settings = typeof settingsTable.$inferSelect;
