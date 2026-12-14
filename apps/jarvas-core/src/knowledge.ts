// JARVIS Knowledge Base - Business Model & Resources
// Contains verified information about the system and available resources

// Knowledge Extraction Metadata
export const KNOWLEDGE_METADATA = {
  version: '1.0.0',
  extractedAt: new Date().toISOString(),
  extractedBy: 'JARVIS System',
  source: 'Eshaare Tours Case Desk',
  entities: 0,
  businessRules: 0,
  statusMachines: 0,
  roles: 0,
  checklistTemplates: 0,
};

export interface Entity {
  name: string;
  description: string;
  fields: { name: string; type: string; description: string }[];
  relationships?: string[];
}

export interface BusinessRule {
  id: string;
  name: string;
  description: string;
  enforcement: string[];
}

export interface StatusMachine {
  entity: string;
  states: string[];
  transitions: Record<string, string[]>;
}

// Core Entities - The Data Model
// Populated dynamically when connected to a data source
export const ENTITIES: Entity[] = [];

// Business Rules - Non-negotiable compliance
// Populated dynamically when connected to a data source
export const BUSINESS_RULES: BusinessRule[] = [];

// Status Machines - Enforced transitions
// Populated dynamically when connected to a data source
export const STATUS_MACHINES: StatusMachine[] = [];

// Role Permissions - RLS enforcement
// Populated dynamically when connected to a data source
export const ROLE_PERMISSIONS: Record<string, Record<string, string>> = {};

// Checklist Templates - Per destination/visa type
// Populated dynamically when connected to a data source
export const CHECKLIST_TEMPLATES: Record<string, Array<{ code: string; label: string; per_traveler: boolean }>> = {};
