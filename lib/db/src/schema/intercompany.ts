import { pgTable, text, numeric, varchar, serial, timestamp, boolean } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const intercompanyTable = pgTable("intercompany", {
  id: serial("id").primaryKey(),
  transactionId: varchar("transaction_id", { length: 50 }).notNull(),
  period: varchar("period", { length: 20 }).notNull(),
  sellingEntity: varchar("selling_entity", { length: 100 }).notNull(),
  buyingEntity: varchar("buying_entity", { length: 100 }).notNull(),
  description: text("description").notNull(),
  amount: numeric("amount", { precision: 15, scale: 2 }).notNull(),
  eliminated: boolean("eliminated").notNull().default(false),
  date: timestamp("date").notNull(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const insertIntercompanySchema = createInsertSchema(intercompanyTable).omit({ id: true, createdAt: true });
export type InsertIntercompany = z.infer<typeof insertIntercompanySchema>;
export type Intercompany = typeof intercompanyTable.$inferSelect;
