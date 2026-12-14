import { relations } from 'drizzle-orm';
import { integer, pgTable, serial, text, timestamp, boolean } from 'drizzle-orm/pg-core';

// Users table (links Firebase Auth UID to relational record, sovereign authority reserved for adwaithdashuae@gmail.com)
export const users = pgTable('users', {
  id: serial('id').primaryKey(),
  uid: text('uid').notNull().unique(), // Firebase Auth UID
  email: text('email').notNull().unique(),
  displayName: text('display_name'),
  callsign: text('callsign').default('Leo'),
  role: text('role').default('restricted_observer'),
  isSovereignRoot: boolean('is_sovereign_root').default(false).notNull(),
  createdAt: timestamp('created_at').defaultNow(),
});

// Ecosystem Devices Table
export const ecosystemDevices = pgTable('ecosystem_devices', {
  id: text('id').primaryKey(), // e.g. 'dev-s26-ultra'
  name: text('name').notNull(),
  type: text('type').notNull(),
  model: text('model').notNull(),
  os: text('os').notNull(),
  status: text('status').notNull(),
  battery: integer('battery').notNull(),
  connectionType: text('connection_type').notNull(),
  ipAddress: text('ip_address').notNull(),
  metricsJson: text('metrics_json').notNull(),
  updatedAt: timestamp('updated_at').defaultNow(),
});

// Actions Authorization Ledger
export const actionsLedger = pgTable('actions_ledger', {
  id: text('id').primaryKey(),
  title: text('title').notNull(),
  description: text('description').notNull(),
  targetDevice: text('target_device').notNull(),
  category: text('category').notNull(),
  riskLevel: text('risk_level').notNull(),
  status: text('status').notNull(),
  commandPayload: text('command_payload'),
  proposedAt: text('proposed_at').notNull(),
  decidedAt: timestamp('decided_at'),
  createdAt: timestamp('created_at').defaultNow(),
});

// Autonomous Knowledge Deltas Table
export const knowledgeRecords = pgTable('knowledge_records', {
  id: text('id').primaryKey(),
  minuteIndex: integer('minute_index').notNull(),
  timestamp: text('timestamp').notNull(),
  source: text('source').notNull(),
  headline: text('headline').notNull(),
  summary: text('summary').notNull(),
  category: text('category').notNull(),
  confidenceScore: text('confidence_score').notNull(),
  tokensProcessed: integer('tokens_processed').notNull(),
  offlineGenerated: boolean('offline_generated').notNull().default(true),
  createdAt: timestamp('created_at').defaultNow(),
});

// Plugins Table
export const pluginsRegistry = pgTable('plugins_registry', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  category: text('category').notNull(),
  description: text('description').notNull(),
  endpoint: text('endpoint').notNull(),
  authMethod: text('auth_method').notNull(),
  enabled: boolean('enabled').notNull().default(true),
  configJson: text('config_json').notNull(),
  updatedAt: timestamp('updated_at').defaultNow(),
});
