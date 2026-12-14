// JARVIS System Type Definitions

export type ViewType = 
  | 'briefing'
  | 'command'
  | 'circuit'
  | 'knowledge'
  | 'memory'
  | 'agents'
  | 'workflows'
  | 'audit'
  | 'compliance'
  | 'eshoare'
  | 'settings';

export type NodeState = 'idle' | 'hover' | 'selected' | 'running' | 'success' | 'warning' | 'error' | 'disabled' | 'waiting';

export type AgentStatus = 'active' | 'idle' | 'processing' | 'error' | 'offline';

export type SystemStatus = 'healthy' | 'degraded' | 'critical' | 'offline';

export interface AuditEvent {
  id: string;
  timestamp: string;
  actor: string;
  action: string;
  entity: string;
  details: string;
  status: 'success' | 'failed' | 'blocked' | 'pending';
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'jarvis';
  content: string;
  timestamp: string;
}

export interface MemoryFile {
  path: string;
  content: string;
  version: number;
  lastModified: string;
  category: 'profile' | 'preferences' | 'area' | 'topic' | 'people';
}
