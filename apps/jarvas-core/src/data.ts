import { CircuitNode, Connection, AgentInfo, ApprovalRequest, WorkflowExecution, AuditEntry, SystemMetric } from './types';

export const circuitNodes: CircuitNode[] = [
  // Layer 0 - User
  { id: 'user', type: 'user', label: 'User / Admin', sublabel: 'Human Control Layer', x: 560, y: 50, icon: '👤', color: '#06b6d4', description: 'End user with full control over high-risk actions', layer: 0 },
  
  // Layer 1 - Intent + Policy
  { id: 'intent', type: 'intent', label: 'Intent Engine', sublabel: 'Classify + Route', x: 380, y: 160, icon: '🎯', color: '#f59e0b', description: 'Classifies user intent and routes to correct handler', layer: 1 },
  { id: 'policy', type: 'security', label: 'Policy Engine', sublabel: 'Permissions + RBAC', x: 740, y: 160, icon: '🛡️', color: '#ef4444', description: 'Granular permission checks and risk classification', layer: 1 },
  
  // Layer 2 - Orchestrator
  { id: 'orchestrator', type: 'orchestrator', label: 'Master Orchestrator', sublabel: 'Central Brain', x: 560, y: 280, icon: '🧠', color: '#8b5cf6', description: 'Central coordination layer - understands, routes, executes', status: 'healthy', layer: 2, metrics: { tasks: 1247, latency: '45ms', uptime: '99.97%' } },
  
  // Layer 3 - Agent Mesh
  { id: 'agent-business', type: 'agent', label: 'Business Agent', x: 120, y: 420, icon: '💼', color: '#3b82f6', description: 'Business planning, operations, SOPs', status: 'active', layer: 3 },
  { id: 'agent-sales', type: 'agent', label: 'Sales Agent', x: 260, y: 420, icon: '📈', color: '#10b981', description: 'Lead qualification, proposals, conversion', status: 'active', layer: 3 },
  { id: 'agent-dev', type: 'agent', label: 'Developer Agent', x: 400, y: 420, icon: '💻', color: '#6366f1', description: 'Code, architecture, APIs, debugging', status: 'processing', layer: 3 },
  { id: 'agent-data', type: 'agent', label: 'Data Agent', x: 540, y: 420, icon: '📊', color: '#f97316', description: 'Analytics, SQL, dashboards, reporting', status: 'active', layer: 3 },
  { id: 'agent-research', type: 'agent', label: 'Research Agent', x: 680, y: 420, icon: '🔍', color: '#ec4899', description: 'Web/document/source research', status: 'idle', layer: 3 },
  { id: 'agent-creative', type: 'agent', label: 'Creative Agent', x: 820, y: 420, icon: '🎨', color: '#a855f7', description: 'Design, images, video, content', status: 'active', layer: 3 },
  { id: 'agent-security', type: 'agent', label: 'Security Agent', x: 960, y: 420, icon: '🔒', color: '#ef4444', description: 'Permissions, vulnerabilities, audit', status: 'active', layer: 3 },
  
  // Layer 4 - Infrastructure
  { id: 'llm-router', type: 'llm', label: 'LLM Router', sublabel: 'Model Selection', x: 160, y: 560, icon: '🤖', color: '#8b5cf6', description: 'Routes to optimal model based on task requirements', status: 'healthy', layer: 4, metrics: { models: 8, requests: '2.4k/hr' } },
  { id: 'mcp-router', type: 'mcp', label: 'MCP Router', sublabel: 'Tool Discovery', x: 360, y: 560, icon: '🔌', color: '#06b6d4', description: 'MCP server discovery and tool orchestration', status: 'healthy', layer: 4, metrics: { servers: 12, tools: 89 } },
  { id: 'api-gateway', type: 'api', label: 'API Gateway', sublabel: 'Auth + Rate Limit', x: 560, y: 560, icon: '🌐', color: '#f59e0b', description: 'Centralized API control with auth and rate limiting', status: 'healthy', layer: 4, metrics: { endpoints: 47, rps: '1.2k' } },
  { id: 'app-connectors', type: 'app', label: 'App Connectors', sublabel: '28 Integrations', x: 760, y: 560, icon: '📱', color: '#10b981', description: 'Connected applications: Gmail, Slack, GitHub, Shopify...', status: 'healthy', layer: 4, metrics: { connected: 28, events: '12k/day' } },
  { id: 'workflow-engine', type: 'workflow', label: 'Workflow Engine', sublabel: 'Durable Execution', x: 960, y: 560, icon: '⚡', color: '#f97316', description: 'Automated workflows with durable execution', status: 'healthy', layer: 4, metrics: { active: 7, completed: 892 } },
  
  // Layer 5 - Data + Storage
  { id: 'knowledge', type: 'knowledge', label: 'Knowledge / RAG', sublabel: 'Vector Search', x: 200, y: 700, icon: '📚', color: '#a855f7', description: 'Retrieval-augmented generation from documents and data', status: 'healthy', layer: 5 },
  { id: 'database', type: 'database', label: 'Database Layer', sublabel: 'PostgreSQL + Redis', x: 440, y: 700, icon: '💾', color: '#10b981', description: 'Business truth - PostgreSQL, Redis, Vector DB', status: 'healthy', layer: 5 },
  { id: 'event-bus', type: 'event-bus', label: 'Event Bus', sublabel: 'Real-time Events', x: 680, y: 700, icon: '📡', color: '#06b6d4', description: 'Central event streaming and pub/sub', status: 'healthy', layer: 5 },
  { id: 'queue', type: 'queue', label: 'Job Queue', sublabel: 'Background Tasks', x: 920, y: 700, icon: '📋', color: '#f59e0b', description: 'Background job processing with retries', status: 'healthy', layer: 5 },
  
  // Layer 6 - Output
  { id: 'approval', type: 'approval', label: 'Human Approval', sublabel: 'Risk Gate', x: 360, y: 830, icon: '✅', color: '#f59e0b', description: 'Human-in-the-loop approval for high-risk actions', status: 'healthy', layer: 6 },
  { id: 'audit', type: 'audit', label: 'Audit Log', sublabel: 'Full Traceability', x: 560, y: 830, icon: '📝', color: '#64748b', description: 'Complete audit trail of all actions', status: 'healthy', layer: 6 },
  { id: 'observability', type: 'observability', label: 'Observability', sublabel: 'Logs + Metrics', x: 760, y: 830, icon: '📈', color: '#22d3ee', description: 'Real-time monitoring, logs, metrics, traces', status: 'healthy', layer: 6 },
];

export const circuitConnections: Connection[] = [
  // User to Intent/Policy
  { id: 'c1', from: 'user', to: 'intent', label: 'Request', color: '#06b6d4' },
  { id: 'c2', from: 'user', to: 'policy', label: 'Auth', color: '#ef4444' },
  
  // Intent/Policy to Orchestrator
  { id: 'c3', from: 'intent', to: 'orchestrator', label: 'Classified Intent', color: '#f59e0b' },
  { id: 'c4', from: 'policy', to: 'orchestrator', label: 'Permissions', color: '#ef4444' },
  
  // Orchestrator to Agents
  { id: 'c5', from: 'orchestrator', to: 'agent-business', color: '#3b82f6' },
  { id: 'c6', from: 'orchestrator', to: 'agent-sales', color: '#10b981' },
  { id: 'c7', from: 'orchestrator', to: 'agent-dev', color: '#6366f1' },
  { id: 'c8', from: 'orchestrator', to: 'agent-data', color: '#f97316' },
  { id: 'c9', from: 'orchestrator', to: 'agent-research', color: '#ec4899' },
  { id: 'c10', from: 'orchestrator', to: 'agent-creative', color: '#a855f7' },
  { id: 'c11', from: 'orchestrator', to: 'agent-security', color: '#ef4444' },
  
  // Agents to Infrastructure
  { id: 'c12', from: 'agent-business', to: 'llm-router', color: '#8b5cf6' },
  { id: 'c13', from: 'agent-sales', to: 'mcp-router', color: '#06b6d4' },
  { id: 'c14', from: 'agent-dev', to: 'api-gateway', color: '#f59e0b' },
  { id: 'c15', from: 'agent-data', to: 'app-connectors', color: '#10b981' },
  { id: 'c16', from: 'agent-research', to: 'workflow-engine', color: '#f97316' },
  { id: 'c17', from: 'agent-creative', to: 'mcp-router', color: '#a855f7' },
  { id: 'c18', from: 'agent-security', to: 'api-gateway', color: '#ef4444' },
  
  // Infrastructure to Data
  { id: 'c19', from: 'llm-router', to: 'knowledge', color: '#8b5cf6' },
  { id: 'c20', from: 'mcp-router', to: 'database', color: '#06b6d4' },
  { id: 'c21', from: 'api-gateway', to: 'event-bus', color: '#f59e0b' },
  { id: 'c22', from: 'app-connectors', to: 'event-bus', color: '#10b981' },
  { id: 'c23', from: 'workflow-engine', to: 'queue', color: '#f97316' },
  
  // Data to Output
  { id: 'c24', from: 'event-bus', to: 'approval', color: '#f59e0b' },
  { id: 'c25', from: 'database', to: 'audit', color: '#64748b' },
  { id: 'c26', from: 'queue', to: 'observability', color: '#22d3ee' },
  
  // Cross connections
  { id: 'c27', from: 'knowledge', to: 'database', label: 'Sync', color: '#334155' },
  { id: 'c28', from: 'event-bus', to: 'queue', label: 'Events', color: '#334155' },
  { id: 'c29', from: 'approval', to: 'audit', label: 'Log', color: '#334155' },
  { id: 'c30', from: 'audit', to: 'observability', label: 'Trace', color: '#334155' },
];

export const agents: AgentInfo[] = [
  { id: 'business', name: 'Business Agent', icon: '💼', color: '#3b82f6', description: 'Business planning, operations, SOPs, decisions', status: 'active', tasksCompleted: 342, activeTasks: 3, avgLatency: '120ms', lastActive: '2s ago', capabilities: ['Planning', 'SOPs', 'Decisions', 'Reports'], connectedTools: ['Notion', 'Sheets', 'Calendar'] },
  { id: 'sales', name: 'Sales Agent', icon: '📈', color: '#10b981', description: 'Lead qualification, proposals, conversion tracking', status: 'active', tasksCompleted: 891, activeTasks: 5, avgLatency: '89ms', lastActive: '1s ago', capabilities: ['Lead Scoring', 'Proposals', 'CRM', 'Pipeline'], connectedTools: ['HubSpot', 'Salesforce', 'Gmail'] },
  { id: 'developer', name: 'Developer Agent', icon: '💻', color: '#6366f1', description: 'Code, architecture, APIs, debugging, testing', status: 'processing', tasksCompleted: 1204, activeTasks: 2, avgLatency: '230ms', lastActive: 'now', capabilities: ['Code Gen', 'Debug', 'Architecture', 'Testing'], connectedTools: ['GitHub', 'VS Code', 'Terminal'] },
  { id: 'data', name: 'Data Agent', icon: '📊', color: '#f97316', description: 'Analytics, SQL, dashboards, data processing', status: 'active', tasksCompleted: 567, activeTasks: 1, avgLatency: '156ms', lastActive: '5s ago', capabilities: ['SQL', 'Analytics', 'Dashboards', 'ETL'], connectedTools: ['Supabase', 'BigQuery', 'Sheets'] },
  { id: 'research', name: 'Research Agent', icon: '🔍', color: '#ec4899', description: 'Web/document/source research and synthesis', status: 'idle', tasksCompleted: 234, activeTasks: 0, avgLatency: '340ms', lastActive: '2m ago', capabilities: ['Web Search', 'Summarize', 'Cite Sources', 'Compare'], connectedTools: ['Browser', 'Arxiv', 'Wikipedia'] },
  { id: 'creative', name: 'Creative Agent', icon: '🎨', color: '#a855f7', description: 'Design, images, video, content creation', status: 'active', tasksCompleted: 178, activeTasks: 2, avgLatency: '890ms', lastActive: '3s ago', capabilities: ['Image Gen', 'Video', 'Design', 'Copy'], connectedTools: ['DALL-E', 'Figma', 'Canva'] },
  { id: 'security', name: 'Security Agent', icon: '🔒', color: '#ef4444', description: 'Permissions, vulnerabilities, audit, secrets', status: 'active', tasksCompleted: 445, activeTasks: 1, avgLatency: '67ms', lastActive: '1s ago', capabilities: ['Audit', 'Scan', 'Permissions', 'Secrets'], connectedTools: ['Vault', 'Snyk', 'GitHub'] },
  { id: 'support', name: 'Support Agent', icon: '🎧', color: '#14b8a6', description: 'Customer messages, tickets, FAQs, resolution', status: 'active', tasksCompleted: 2341, activeTasks: 8, avgLatency: '45ms', lastActive: 'now', capabilities: ['Tickets', 'FAQ', 'Chat', 'Escalation'], connectedTools: ['Zendesk', 'WhatsApp', 'Slack'] },
  { id: 'marketing', name: 'Marketing Agent', icon: '📣', color: '#f43f5e', description: 'Campaigns, SEO, advertising, content strategy', status: 'idle', tasksCompleted: 156, activeTasks: 0, avgLatency: '210ms', lastActive: '5m ago', capabilities: ['Campaigns', 'SEO', 'Ads', 'Content'], connectedTools: ['Meta Ads', 'Google Ads', 'Mailchimp'] },
  { id: 'devops', name: 'DevOps Agent', icon: '🔧', color: '#0ea5e9', description: 'Linux, CI/CD, cloud, infrastructure management', status: 'active', tasksCompleted: 678, activeTasks: 2, avgLatency: '180ms', lastActive: '4s ago', capabilities: ['Deploy', 'Monitor', 'Scale', 'Config'], connectedTools: ['Docker', 'AWS', 'Vercel'] },
  { id: 'mcp', name: 'MCP Agent', icon: '🔗', color: '#06b6d4', description: 'MCP server management, tool discovery, calls', status: 'active', tasksCompleted: 3456, activeTasks: 4, avgLatency: '34ms', lastActive: 'now', capabilities: ['Discovery', 'Schema', 'Calls', 'Registry'], connectedTools: ['MCP Registry', 'Tool Store'] },
  { id: 'ceo', name: 'CEO Agent', icon: '👔', color: '#eab308', description: 'Executive summaries, management intelligence', status: 'idle', tasksCompleted: 89, activeTasks: 0, avgLatency: '560ms', lastActive: '15m ago', capabilities: ['Strategy', 'Reports', 'KPIs', 'Decisions'], connectedTools: ['All Agents', 'Dashboard'] },
];

export const approvalRequests: ApprovalRequest[] = [
  { id: 'apr-001', action: 'Send marketing email to 2,400 contacts', system: 'Mailchimp', reason: 'Weekly newsletter campaign approved by marketing lead', impact: 'External communication to 2,400 subscribers', risk: 2, cost: '$12.00', rollback: 'Cannot unsend - recall within 5min window', exactAction: 'POST /api/campaigns/send {campaign_id: "weekly-47"}', requestedBy: 'Marketing Agent', timestamp: '2 min ago', status: 'pending' },
  { id: 'apr-002', action: 'Deploy v2.4.1 to production', system: 'Vercel', reason: 'All tests passed, security scan clean, staging verified', impact: 'Production deployment affecting all users', risk: 3, cost: '$0.00', rollback: 'Instant rollback to v2.4.0 available', exactAction: 'vercel --prod --force', requestedBy: 'DevOps Agent', timestamp: '5 min ago', status: 'pending' },
  { id: 'apr-003', action: 'Process refund of $349.00 to customer #8847', system: 'Stripe', reason: 'Customer reported defective product, support verified', impact: 'Financial transaction - $349.00 refund', risk: 3, cost: '$349.00', rollback: 'Refund reversal possible within 24h', exactAction: 'stripe refunds.create {charge: "ch_3N..."}', requestedBy: 'Support Agent', timestamp: '8 min ago', status: 'pending' },
  { id: 'apr-004', action: 'Update CRM pipeline status for 12 leads', system: 'HubSpot', reason: 'Auto-qualification completed for inbound leads', impact: 'Internal CRM update - no external impact', risk: 1, rollback: 'Reversible via audit log', exactAction: 'PATCH /crm/contacts/batch {12 records}', requestedBy: 'Sales Agent', timestamp: '12 min ago', status: 'approved' },
  { id: 'apr-005', action: 'Rotate API keys for production database', system: 'Vault', reason: 'Scheduled quarterly key rotation per security policy', impact: 'Temporary service interruption during rotation', risk: 3, cost: '$0.00', rollback: 'Previous keys available for 24h grace period', exactAction: 'vault write database/rotate-role prod-db', requestedBy: 'Security Agent', timestamp: '1h ago', status: 'approved' },
];

export const workflowExecutions: WorkflowExecution[] = [
  {
    id: 'wf-001', name: 'Lead Processing Pipeline', status: 'running', progress: 65, trigger: 'Event: lead.created', startedAt: '3 min ago',
    steps: [
      { id: 's1', type: 'trigger', label: 'New Lead Detected', status: 'completed', duration: '0.1s' },
      { id: 's2', type: 'ai', label: 'Data Agent: Validate & Normalize', status: 'completed', agent: 'Data Agent', duration: '2.3s' },
      { id: 's3', type: 'api', label: 'CRM Agent: Deduplicate Check', status: 'completed', agent: 'CRM Agent', duration: '1.1s' },
      { id: 's4', type: 'ai', label: 'Sales Agent: Score Lead', status: 'running', agent: 'Sales Agent' },
      { id: 's5', type: 'condition', label: 'Score > 80?', status: 'pending' },
      { id: 's6', type: 'approval', label: 'Human Review', status: 'pending' },
      { id: 's7', type: 'app', label: 'Send Welcome Email', status: 'pending' },
      { id: 's8', type: 'end', label: 'Update Analytics', status: 'pending' },
    ]
  },
  {
    id: 'wf-002', name: 'Code Review & Deploy', status: 'running', progress: 40, trigger: 'Webhook: PR merged', startedAt: '8 min ago',
    steps: [
      { id: 's1', type: 'trigger', label: 'PR Merged', status: 'completed', duration: '0.1s' },
      { id: 's2', type: 'ai', label: 'Security Agent: Scan', status: 'completed', agent: 'Security Agent', duration: '12.4s' },
      { id: 's3', type: 'ai', label: 'QA Agent: Run Tests', status: 'completed', agent: 'QA Agent', duration: '45.2s' },
      { id: 's4', type: 'condition', label: 'All Tests Pass?', status: 'completed', duration: '0.1s' },
      { id: 's5', type: 'approval', label: 'Production Deploy Approval', status: 'pending' },
      { id: 's6', type: 'app', label: 'DevOps: Deploy to Prod', status: 'pending' },
      { id: 's7', type: 'message', label: 'Notify Team', status: 'pending' },
      { id: 's8', type: 'end', label: 'Update Status', status: 'pending' },
    ]
  },
  {
    id: 'wf-003', name: 'Customer Support Auto-Reply', status: 'completed', progress: 100, trigger: 'Event: ticket.created', startedAt: '15 min ago',
    steps: [
      { id: 's1', type: 'trigger', label: 'Ticket Created', status: 'completed', duration: '0.1s' },
      { id: 's2', type: 'ai', label: 'Classify Intent', status: 'completed', agent: 'Support Agent', duration: '0.8s' },
      { id: 's3', type: 'database', label: 'Search Knowledge Base', status: 'completed', duration: '0.3s' },
      { id: 's4', type: 'ai', label: 'Generate Response', status: 'completed', agent: 'Support Agent', duration: '1.2s' },
      { id: 's5', type: 'app', label: 'Send Reply via WhatsApp', status: 'completed', duration: '0.5s' },
      { id: 's6', type: 'end', label: 'Log & Analytics', status: 'completed', duration: '0.1s' },
    ]
  },
];

export const auditLog: AuditEntry[] = [
  { id: 'a1', timestamp: '14:32:01', user: 'System', agent: 'Sales Agent', action: 'Lead scored', target: 'lead-8847', status: 'success', risk: 0 },
  { id: 'a2', timestamp: '14:31:58', user: 'System', agent: 'Data Agent', action: 'Data validated', target: 'lead-8847', status: 'success', risk: 0 },
  { id: 'a3', timestamp: '14:31:45', user: 'admin@company', agent: 'DevOps Agent', action: 'Deploy requested', target: 'production', status: 'pending', risk: 3 },
  { id: 'a4', timestamp: '14:30:12', user: 'System', agent: 'Support Agent', action: 'Auto-reply sent', target: 'ticket-2234', status: 'success', risk: 1 },
  { id: 'a5', timestamp: '14:29:33', user: 'System', agent: 'Security Agent', action: 'API scan completed', target: 'api-gateway', status: 'success', risk: 0 },
  { id: 'a6', timestamp: '14:28:10', user: 'System', agent: 'Marketing Agent', action: 'Campaign draft created', target: 'campaign-47', status: 'success', risk: 0 },
  { id: 'a7', timestamp: '14:27:55', user: 'admin@company', agent: 'Security Agent', action: 'Key rotation approved', target: 'prod-db-keys', status: 'success', risk: 3 },
  { id: 'a8', timestamp: '14:25:00', user: 'System', agent: 'MCP Agent', action: 'Tool discovered', target: 'filesystem-mcp', status: 'success', risk: 0 },
];

export const systemMetrics: SystemMetric[] = [
  { name: 'API Requests', icon: '🌐', value: '12.4k/min', change: 8.2, status: 'healthy', data: Array.from({length: 20}, (_, i) => ({ time: `${i}m`, value: 8000 + Math.random() * 6000 })) },
  { name: 'Agent Tasks', icon: '🤖', value: '847/hr', change: 12.5, status: 'healthy', data: Array.from({length: 20}, (_, i) => ({ time: `${i}m`, value: 500 + Math.random() * 500 })) },
  { name: 'LLM Tokens', icon: '🧠', value: '2.1M/hr', change: -3.1, status: 'healthy', data: Array.from({length: 20}, (_, i) => ({ time: `${i}m`, value: 1500000 + Math.random() * 800000 })) },
  { name: 'Error Rate', icon: '⚠️', value: '0.12%', change: -15.3, status: 'healthy', data: Array.from({length: 20}, (_, i) => ({ time: `${i}m`, value: Math.random() * 0.3 })) },
  { name: 'Avg Latency', icon: '⚡', value: '145ms', change: -5.7, status: 'healthy', data: Array.from({length: 20}, (_, i) => ({ time: `${i}m`, value: 100 + Math.random() * 100 })) },
  { name: 'Cost Today', icon: '💰', value: '$284.50', change: 4.2, status: 'degraded', data: Array.from({length: 20}, (_, i) => ({ time: `${i}m`, value: 200 + Math.random() * 100 })) },
];
