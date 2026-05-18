import { pgTable, text, serial, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const processedUsersTable = pgTable("processed_users", {
  id: serial("id").primaryKey(),
  pageId: text("page_id").notNull(),
  commenterId: text("commenter_id").notNull(),
  postId: text("post_id").notNull(),
  dmSentAt: timestamp("dm_sent_at", { withTimezone: true }).notNull().defaultNow(),
});

export const insertProcessedUserSchema = createInsertSchema(processedUsersTable).omit({ id: true, dmSentAt: true });
export type InsertProcessedUser = z.infer<typeof insertProcessedUserSchema>;
export type ProcessedUser = typeof processedUsersTable.$inferSelect;
