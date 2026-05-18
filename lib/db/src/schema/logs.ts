import { pgTable, text, serial, boolean, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const logsTable = pgTable("logs", {
  id: serial("id").primaryKey(),
  pageId: text("page_id"),
  userName: text("user_name"),
  commentText: text("comment_text"),
  replySent: boolean("reply_sent").notNull().default(false),
  dmSent: boolean("dm_sent").notNull().default(false),
  status: text("status").notNull().default("success"), // "success" | "failed" | "reply_only"
  errorMessage: text("error_message"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const insertLogSchema = createInsertSchema(logsTable).omit({ id: true, createdAt: true });
export type InsertLog = z.infer<typeof insertLogSchema>;
export type Log = typeof logsTable.$inferSelect;
