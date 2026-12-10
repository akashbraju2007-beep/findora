import { relations } from 'drizzle-orm';
import { boolean, integer, pgTable, serial, text, timestamp } from 'drizzle-orm/pg-core';

export const users = pgTable('users', {
  id: serial('id').primaryKey(),
  uid: text('uid').notNull().unique(),
  email: text('email').notNull().unique(),
  fullName: text('full_name').notNull(),
  phone: text('phone'),
  avatarUrl: text('avatar_url'),
  passwordHash: text('password_hash'),
  authProvider: text('auth_provider').notNull().default('email'),
  resetTokenHash: text('reset_token_hash'),
  resetTokenExpiresAt: timestamp('reset_token_expires_at'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const items = pgTable('items', {
  id: serial('id').primaryKey(),
  reportCode: text('report_code').notNull().unique(),
  type: text('type').notNull(), // 'lost' | 'found'
  userId: integer('user_id').references(() => users.id, { onDelete: 'set null' }),
  reporterName: text('reporter_name').notNull(),
  reporterEmail: text('reporter_email').notNull(),
  itemName: text('item_name').notNull(),
  category: text('category').notNull(),
  description: text('description').notNull(),
  imageUrl: text('image_url'),
  location: text('location').notNull(),
  eventDate: text('event_date').notNull(),
  distinguishingFeatures: text('distinguishing_features'),
  conditionOrStatus: text('condition_or_status'),
  additionalInfo: text('additional_info'),
  investigationStatus: text('investigation_status').notNull().default('investigating'), // 'investigating' | 'matched' | 'recovered' | 'closed'
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const matches = pgTable('matches', {
  id: serial('id').primaryKey(),
  lostItemId: integer('lost_item_id')
    .references(() => items.id, { onDelete: 'cascade' })
    .notNull(),
  foundItemId: integer('found_item_id')
    .references(() => items.id, { onDelete: 'cascade' })
    .notNull(),
  confidenceScore: integer('confidence_score').notNull(),
  visualScore: integer('visual_score').notNull().default(0),
  locationScore: integer('location_score').notNull().default(0),
  descriptionScore: integer('description_score').notNull().default(0),
  aiReasoning: text('ai_reasoning').notNull(),
  matchedSignals: text('matched_signals').notNull().default('[]'),
  status: text('status').notNull().default('pending'), // 'pending' | 'verified' | 'rejected' | 'recovered'
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const notifications = pgTable('notifications', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  title: text('title').notNull(),
  message: text('message').notNull(),
  relatedItemId: integer('related_item_id').references(() => items.id, { onDelete: 'set null' }),
  relatedMatchId: integer('related_match_id').references(() => matches.id, { onDelete: 'set null' }),
  isRead: boolean('is_read').notNull().default(false),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const usersRelations = relations(users, ({ many }) => ({
  items: many(items),
  notifications: many(notifications),
}));

export const itemsRelations = relations(items, ({ one }) => ({
  reporter: one(users, {
    fields: [items.userId],
    references: [users.id],
  }),
}));

export const notificationsRelations = relations(notifications, ({ one }) => ({
  user: one(users, {
    fields: [notifications.userId],
    references: [users.id],
  }),
}));
