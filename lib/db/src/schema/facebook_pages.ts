import { pgTable, text, serial, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const facebookPagesTable = pgTable("facebook_pages", {
  id: serial("id").primaryKey(),
  pageId: text("page_id").notNull().unique(),
  pageName: text("page_name").notNull(),
  pageAccessToken: text("page_access_token").notNull(),
  connectedAt: timestamp("connected_at", { withTimezone: true }).notNull().defaultNow(),
});

export const insertFacebookPageSchema = createInsertSchema(facebookPagesTable).omit({ id: true, connectedAt: true });
export type InsertFacebookPage = z.infer<typeof insertFacebookPageSchema>;
export type FacebookPage = typeof facebookPagesTable.$inferSelect;
