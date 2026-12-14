import { useState } from 'react';

type RegistryType = 'applications' | 'agents' | 'mcp-servers' | 'apis' | 'models' | 'workflows' | 'databases' | 'queues' | 'secrets' | 'knowledge';

interface RegistryEntry {
  id: string;
  name: string;
  type: string;
  status: 'active' | 'inactive' | 'error' | 'pending';
  environment: string;
  owner: string;
  lastCheck: string;
  health: number;
}

const registryData: Record<RegistryType, RegistryEntry[]> = {
  applications: [
    { id: 'app-01', name: 'Gmail', type: 'Communication', status: 'active', environment: 'production', owner: 'Google', lastCheck: '2s ago', health: 99 },
    { id: 'app-02', name: 'Slack', type: 'Communication', status: 'active', environment: 'production', owner: 'Salesforce', lastCheck: '1s ago', health: 100 },
    { id: 'app-03', name: 'GitHub', type: 'Development', status: 'active', environment: 'production', owner: 'Microsoft', lastCheck: '3s ago', health: 98 },
    { id: 'app-04', name: 'Notion', type: 'Productivity', status: 'active', environment: 'production', owner: 'Notion Labs', lastCheck: '5s ago', health: 97 },
    { id: 'app-05', name: 'Shopify', type: 'E-commerce', status: 'active', environment: 'production', owner: 'Shopify Inc', lastCheck: '2s ago', health: 99 },
    { id: 'app-06', name: 'HubSpot', type: 'CRM', status: 'active', environment: 'production', owner: 'HubSpot', lastCheck: '4s ago', health: 96 },
    { id: 'app-07', name: 'Figma', type: 'Design', status: 'active', environment: 'production', owner: 'Figma Inc', lastCheck: '6s ago', health: 95 },
    { id: 'app-08', name: 'Vercel', type: 'Deployment', status: 'active', environment: 'production', owner: 'Vercel', lastCheck: '1s ago', health: 100 },
    { id: 'app-09', name: 'Supabase', type: 'Database', status: 'active', environment: 'production', owner: 'Supabase', lastCheck: '2s ago', health: 99 },
    { id: 'app-10', name: 'Canva', type: 'Design', status: 'inactive', environment: 'production', owner: 'Canva', lastCheck: '1h ago', health: 0 },
  ],
  agents: [
    { id: 'ag-01', name: 'Business Agent', type: 'Domain', status: 'active', environment: 'production', owner: 'System', lastCheck: '1s ago', health: 98 },
    { id: 'ag-02', name: 'Sales Agent', type: 'Domain', status: 'active', environment: 'production', owner: 'System', lastCheck: '1s ago', health: 99 },
    { id: 'ag-03', name: 'Developer Agent', type: 'Domain', status: 'active', environment: 'production', owner: 'System', lastCheck: 'now', health: 97 },
    { id: 'ag-04', name: 'Data Agent', type: 'Domain', status: 'active', environment: 'production', owner: 'System', lastCheck: '2s ago', health: 96 },
    { id: 'ag-05', name: 'Research Agent', type: 'Domain', status: 'inactive', environment: 'production', owner: 'System', lastCheck: '2m ago', health: 100 },
    { id: 'ag-06', name: 'Creative Agent', type: 'Domain', status: 'active', environment: 'production', owner: 'System', lastCheck: '3s ago', health: 88 },
    { id: 'ag-07', name: 'Security Agent', type: 'Domain', status: 'active', environment: 'production', owner: 'System', lastCheck: '1s ago', health: 100 },
    { id: 'ag-08', name: 'Support Agent', type: 'Domain', status: 'active', environment: 'production', owner: 'System', lastCheck: 'now', health: 99 },
    { id: 'ag-09', name: 'DevOps Agent', type: 'Domain', status: 'active', environment: 'production', owner: 'System', lastCheck: '4s ago', health: 95 },
    { id: 'ag-10', name: 'MCP Agent', type: 'Infrastructure', status: 'active', environment: 'production', owner: 'System', lastCheck: 'now', health: 100 },
    { id: 'ag-11', name: 'Marketing Agent', type: 'Domain', status: 'inactive', environment: 'production', owner: 'System', lastCheck: '5m ago', health: 100 },
    { id: 'ag-12', name: 'CEO Agent', type: 'Executive', status: 'inactive', environment: 'production', owner: 'System', lastCheck: '15m ago', health: 100 },
  ],
  'mcp-servers': [
    { id: 'mcp-01', name: 'filesystem', type: 'stdio', status: 'active', environment: 'production', owner: 'Local', lastCheck: '1s ago', health: 100 },
    { id: 'mcp-02', name: 'github', type: 'streamable-http', status: 'active', environment: 'production', owner: 'GitHub', lastCheck: '2s ago', health: 99 },
    { id: 'mcp-03', name: 'postgres', type: 'stdio', status: 'active', environment: 'production', owner: 'Local', lastCheck: '1s ago', health: 100 },
    { id: 'mcp-04', name: 'browser', type: 'streamable-http', status: 'active', environment: 'production', owner: 'Local', lastCheck: '3s ago', health: 97 },
    { id: 'mcp-05', name: 'slack', type: 'streamable-http', status: 'active', environment: 'production', owner: 'Slack', lastCheck: '2s ago', health: 98 },
    { id: 'mcp-06', name: 'notion', type: 'streamable-http', status: 'active', environment: 'production', owner: 'Notion', lastCheck: '4s ago', health: 96 },
    { id: 'mcp-07', name: 'shopify', type: 'streamable-http', status: 'active', environment: 'production', owner: 'Shopify', lastCheck: '2s ago', health: 99 },
    { id: 'mcp-08', name: 'figma', type: 'streamable-http', status: 'active', environment: 'staging', owner: 'Figma', lastCheck: '5s ago', health: 94 },
  ],
  apis: [
    { id: 'api-01', name: 'OpenAI API', type: 'REST', status: 'active', environment: 'production', owner: 'OpenAI', lastCheck: '1s ago', health: 99 },
    { id: 'api-02', name: 'Anthropic API', type: 'REST', status: 'active', environment: 'production', owner: 'Anthropic', lastCheck: '2s ago', health: 100 },
    { id: 'api-03', name: 'Google AI', type: 'REST', status: 'active', environment: 'production', owner: 'Google', lastCheck: '3s ago', health: 98 },
    { id: 'api-04', name: 'Stripe API', type: 'REST', status: 'active', environment: 'production', owner: 'Stripe', lastCheck: '1s ago', health: 100 },
    { id: 'api-05', name: 'Twilio API', type: 'REST', status: 'active', environment: 'production', owner: 'Twilio', lastCheck: '4s ago', health: 97 },
    { id: 'api-06', name: 'Meta Ads API', type: 'REST', status: 'active', environment: 'production', owner: 'Meta', lastCheck: '2s ago', health: 95 },
  ],
  models: [
    { id: 'mdl-01', name: 'GPT-4 Turbo', type: 'reasoning', status: 'active', environment: 'production', owner: 'OpenAI', lastCheck: '1s ago', health: 99 },
    { id: 'mdl-02', name: 'Claude 3.5 Sonnet', type: 'reasoning', status: 'active', environment: 'production', owner: 'Anthropic', lastCheck: '2s ago', health: 100 },
    { id: 'mdl-03', name: 'Gemini Pro', type: 'multimodal', status: 'active', environment: 'production', owner: 'Google', lastCheck: '3s ago', health: 98 },
    { id: 'mdl-04', name: 'DALL-E 3', type: 'vision', status: 'active', environment: 'production', owner: 'OpenAI', lastCheck: '5s ago', health: 94 },
    { id: 'mdl-05', name: 'text-embedding-3', type: 'embedding', status: 'active', environment: 'production', owner: 'OpenAI', lastCheck: '1s ago', health: 100 },
    { id: 'mdl-06', name: 'Llama 3 (local)', type: 'reasoning', status: 'active', environment: 'production', owner: 'Local', lastCheck: '2s ago', health: 97 },
  ],
  workflows: [
    { id: 'wf-01', name: 'Lead Processing Pipeline', type: 'event-triggered', status: 'active', environment: 'production', owner: 'Sales Agent', lastCheck: 'now', health: 98 },
    { id: 'wf-02', name: 'Code Review & Deploy', type: 'webhook', status: 'active', environment: 'production', owner: 'DevOps Agent', lastCheck: '1s ago', health: 95 },
    { id: 'wf-03', name: 'Customer Auto-Reply', type: 'event-triggered', status: 'active', environment: 'production', owner: 'Support Agent', lastCheck: '2s ago', health: 100 },
    { id: 'wf-04', name: 'Daily Report Generation', type: 'scheduled', status: 'active', environment: 'production', owner: 'Data Agent', lastCheck: '5m ago', health: 99 },
    { id: 'wf-05', name: 'Security Scan', type: 'scheduled', status: 'active', environment: 'production', owner: 'Security Agent', lastCheck: '30m ago', health: 100 },
  ],
  databases: [
    { id: 'db-01', name: 'PostgreSQL Primary', type: 'relational', status: 'active', environment: 'production', owner: 'Infrastructure', lastCheck: '1s ago', health: 99 },
    { id: 'db-02', name: 'Redis Cache', type: 'cache', status: 'active', environment: 'production', owner: 'Infrastructure', lastCheck: '1s ago', health: 100 },
    { id: 'db-03', name: 'Pinecone Vector DB', type: 'vector', status: 'active', environment: 'production', owner: 'Infrastructure', lastCheck: '2s ago', health: 98 },
    { id: 'db-04', name: 'Supabase', type: 'relational', status: 'active', environment: 'production', owner: 'Infrastructure', lastCheck: '1s ago', health: 99 },
  ],
  queues: [
    { id: 'q-01', name: 'Task Queue', type: 'background', status: 'active', environment: 'production', owner: 'Infrastructure', lastCheck: '1s ago', health: 100 },
    { id: 'q-02', name: 'Email Queue', type: 'notification', status: 'active', environment: 'production', owner: 'Infrastructure', lastCheck: '2s ago', health: 99 },
    { id: 'q-03', name: 'Webhook Queue', type: 'integration', status: 'active', environment: 'production', owner: 'Infrastructure', lastCheck: '1s ago', health: 100 },
    { id: 'q-04', name: 'Dead Letter Queue', type: 'error', status: 'active', environment: 'production', owner: 'Infrastructure', lastCheck: '5s ago', health: 95 },
  ],
  secrets: [
    { id: 'sec-01', name: 'OPENAI_API_KEY', type: 'api-key', status: 'active', environment: 'production', owner: 'System', lastCheck: '2h ago', health: 100 },
    { id: 'sec-02', name: 'ANTHROPIC_API_KEY', type: 'api-key', status: 'active', environment: 'production', owner: 'System', lastCheck: '2h ago', health: 100 },
    { id: 'sec-03', name: 'STRIPE_SECRET', type: 'api-key', status: 'active', environment: 'production', owner: 'System', lastCheck: '2h ago', health: 100 },
    { id: 'sec-04', name: 'DATABASE_URL', type: 'connection', status: 'active', environment: 'production', owner: 'System', lastCheck: '1h ago', health: 100 },
    { id: 'sec-05', name: 'OAUTH_GOOGLE', type: 'oauth', status: 'active', environment: 'production', owner: 'System', lastCheck: '2h ago', health: 100 },
  ],
  knowledge: [
    { id: 'kb-01', name: 'Company SOPs', type: 'documents', status: 'active', environment: 'production', owner: 'Business', lastCheck: '1h ago', health: 100 },
    { id: 'kb-02', name: 'Product Documentation', type: 'documents', status: 'active', environment: 'production', owner: 'Product', lastCheck: '30m ago', health: 100 },
    { id: 'kb-03', name: 'Customer FAQ', type: 'documents', status: 'active', environment: 'production', owner: 'Support', lastCheck: '2h ago', health: 98 },
    { id: 'kb-04', name: 'Technical Architecture', type: 'documents', status: 'active', environment: 'production', owner: 'Engineering', lastCheck: '1d ago', health: 95 },
  ],
};

const registryTabs: { key: RegistryType; label: string; icon: string }[] = [
  { key: 'applications', label: 'Applications', icon: '📱' },
  { key: 'agents', label: 'Agents', icon: '🤖' },
  { key: 'mcp-servers', label: 'MCP Servers', icon: '🔗' },
  { key: 'apis', label: 'APIs', icon: '🌐' },
  { key: 'models', label: 'Models', icon: '🧠' },
  { key: 'workflows', label: 'Workflows', icon: '⚡' },
  { key: 'databases', label: 'Databases', icon: '💾' },
  { key: 'queues', label: 'Queues', icon: '📋' },
  { key: 'secrets', label: 'Secrets', icon: '🔐' },
  { key: 'knowledge', label: 'Knowledge', icon: '📚' },
];

export default function RegistryView() {
  const [activeTab, setActiveTab] = useState<RegistryType>('applications');
  const entries = registryData[activeTab];

  return (
    <div className="w-full h-full overflow-y-auto bg-[#050810] p-6">
      {/* Header */}
      <div className="mb-6">
        <h2 className="text-xl font-bold text-white flex items-center gap-2">
          <span>📋</span> Universal Registry
        </h2>
        <p className="text-xs text-slate-500 mt-1">Complete inventory of all registered systems, agents, tools, and resources</p>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-1 mb-4 overflow-x-auto pb-2">
        {registryTabs.map(tab => (
          <button
            key={tab.key}
            onClick={() => setActiveTab(tab.key)}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-all ${
              activeTab === tab.key
                ? 'bg-cyan-500/15 text-cyan-400 border border-cyan-500/30'
                : 'bg-white/5 text-slate-400 border border-white/5 hover:border-white/10'
            }`}
          >
            <span>{tab.icon}</span>
            <span>{tab.label}</span>
            <span className="text-[9px] bg-white/5 px-1 rounded">{entries.length}</span>
          </button>
        ))}
      </div>

      {/* Registry Table */}
      <div className="bg-[#0d1320] border border-white/5 rounded-xl overflow-hidden">
        <table className="w-full">
          <thead>
            <tr className="border-b border-white/5">
              <th className="text-left text-[10px] text-slate-500 uppercase tracking-wider px-4 py-3">Name</th>
              <th className="text-left text-[10px] text-slate-500 uppercase tracking-wider px-4 py-3">Type</th>
              <th className="text-left text-[10px] text-slate-500 uppercase tracking-wider px-4 py-3">Status</th>
              <th className="text-left text-[10px] text-slate-500 uppercase tracking-wider px-4 py-3">Environment</th>
              <th className="text-left text-[10px] text-slate-500 uppercase tracking-wider px-4 py-3">Owner</th>
              <th className="text-left text-[10px] text-slate-500 uppercase tracking-wider px-4 py-3">Health</th>
              <th className="text-left text-[10px] text-slate-500 uppercase tracking-wider px-4 py-3">Last Check</th>
            </tr>
          </thead>
          <tbody>
            {entries.map(entry => (
              <tr key={entry.id} className="border-b border-white/5 hover:bg-white/[0.02] transition-colors">
                <td className="px-4 py-2.5">
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-white font-medium">{entry.name}</span>
                  </div>
                </td>
                <td className="px-4 py-2.5">
                  <span className="text-[10px] bg-white/5 text-slate-300 px-2 py-0.5 rounded">{entry.type}</span>
                </td>
                <td className="px-4 py-2.5">
                  <div className="flex items-center gap-1.5">
                    <div className={`w-1.5 h-1.5 rounded-full ${
                      entry.status === 'active' ? 'bg-emerald-400' :
                      entry.status === 'inactive' ? 'bg-slate-500' :
                      entry.status === 'error' ? 'bg-red-400' : 'bg-amber-400'
                    }`} />
                    <span className="text-xs text-slate-300 capitalize">{entry.status}</span>
                  </div>
                </td>
                <td className="px-4 py-2.5">
                  <span className={`text-[10px] px-1.5 py-0.5 rounded ${
                    entry.environment === 'production' ? 'bg-red-500/10 text-red-400' :
                    entry.environment === 'staging' ? 'bg-amber-500/10 text-amber-400' :
                    'bg-blue-500/10 text-blue-400'
                  }`}>{entry.environment}</span>
                </td>
                <td className="px-4 py-2.5 text-xs text-slate-400">{entry.owner}</td>
                <td className="px-4 py-2.5">
                  <div className="flex items-center gap-2">
                    <div className="w-12 h-1.5 bg-white/5 rounded-full overflow-hidden">
                      <div className={`h-full rounded-full ${
                        entry.health >= 95 ? 'bg-emerald-400' :
                        entry.health >= 80 ? 'bg-amber-400' :
                        entry.health > 0 ? 'bg-red-400' : 'bg-slate-600'
                      }`} style={{ width: `${entry.health}%` }} />
                    </div>
                    <span className="text-[10px] text-slate-400 font-mono">{entry.health}%</span>
                  </div>
                </td>
                <td className="px-4 py-2.5 text-[10px] text-slate-500">{entry.lastCheck}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Summary */}
      <div className="mt-4 flex items-center gap-4">
        <span className="text-[10px] text-slate-500">
          Total: {Object.values(registryData).reduce((sum, entries) => sum + entries.length, 0)} registered items
        </span>
        <span className="text-[10px] text-slate-500">
          Active: {Object.values(registryData).flat().filter(e => e.status === 'active').length}
        </span>
        <span className="text-[10px] text-slate-500">
          Environments: production, staging, development
        </span>
      </div>
    </div>
  );
}
