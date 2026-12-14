import { useState } from 'react';

const services = [
  { name: 'Master Orchestrator', type: 'core', status: 'healthy', latency: '45ms', rps: '2.4k', errors: '0.01%', cpu: 34, mem: 62 },
  { name: 'LLM Router', type: 'core', status: 'healthy', latency: '12ms', rps: '1.8k', errors: '0.00%', cpu: 22, mem: 45 },
  { name: 'MCP Router', type: 'core', status: 'healthy', latency: '8ms', rps: '3.2k', errors: '0.02%', cpu: 18, mem: 38 },
  { name: 'API Gateway', type: 'core', status: 'healthy', latency: '23ms', rps: '12.4k', errors: '0.05%', cpu: 56, mem: 71 },
  { name: 'Event Bus', type: 'infra', status: 'healthy', latency: '2ms', rps: '45k', errors: '0.00%', cpu: 28, mem: 52 },
  { name: 'PostgreSQL', type: 'data', status: 'healthy', latency: '5ms', rps: '8.1k', errors: '0.00%', cpu: 42, mem: 78 },
  { name: 'Redis Cache', type: 'data', status: 'healthy', latency: '1ms', rps: '24k', errors: '0.00%', cpu: 12, mem: 65 },
  { name: 'Vector DB', type: 'data', status: 'healthy', latency: '15ms', rps: '450', errors: '0.01%', cpu: 38, mem: 82 },
  { name: 'Job Queue', type: 'infra', status: 'healthy', latency: '3ms', rps: '890', errors: '0.10%', cpu: 15, mem: 34 },
  { name: 'Workflow Engine', type: 'core', status: 'degraded', latency: '120ms', rps: '120', errors: '1.20%', cpu: 78, mem: 89 },
  { name: 'Agent: Sales', type: 'agent', status: 'active', latency: '89ms', rps: '45', errors: '0.00%', cpu: 25, mem: 40 },
  { name: 'Agent: Developer', type: 'agent', status: 'processing', latency: '230ms', rps: '12', errors: '0.50%', cpu: 65, mem: 72 },
  { name: 'Agent: Support', type: 'agent', status: 'active', latency: '45ms', rps: '89', errors: '0.00%', cpu: 30, mem: 48 },
  { name: 'Agent: Creative', type: 'agent', status: 'active', latency: '890ms', rps: '5', errors: '2.00%', cpu: 82, mem: 91 },
];

const recentLogs = [
  { time: '14:32:01.234', level: 'info', service: 'orchestrator', message: 'Task TASK-8847 routed to Sales Agent' },
  { time: '14:32:00.891', level: 'info', service: 'llm-router', message: 'Selected gpt-4-turbo for complex reasoning (est. 2.4k tokens)' },
  { time: '14:31:58.445', level: 'warn', service: 'workflow-engine', message: 'Step 4/8 exceeded timeout threshold (120ms > 100ms)' },
  { time: '14:31:55.123', level: 'info', service: 'mcp-router', message: 'Tool call: filesystem.read_file → success (23ms)' },
  { time: '14:31:52.678', level: 'info', service: 'api-gateway', message: 'POST /api/leads/score → 200 (89ms)' },
  { time: '14:31:50.334', level: 'error', service: 'agent-creative', message: 'DALL-E API rate limit reached, queuing retry in 30s' },
  { time: '14:31:48.901', level: 'info', service: 'event-bus', message: 'Published: lead.scored {lead_id: 8847, score: 87}' },
  { time: '14:31:45.567', level: 'info', service: 'approval-engine', message: 'Approval request created: APR-002 (deploy to production)' },
  { time: '14:31:42.234', level: 'info', service: 'security-agent', message: 'API scan completed: 0 vulnerabilities found' },
  { time: '14:31:40.891', level: 'warn', service: 'queue', message: 'Dead letter queue: 2 messages older than 1h' },
];

export default function ObservabilityView() {
  const [activeTab, setActiveTab] = useState<'services' | 'logs' | 'traces'>('services');
  const [logFilter, setLogFilter] = useState<'all' | 'error' | 'warn' | 'info'>('all');

  const filteredLogs = logFilter === 'all' ? recentLogs : recentLogs.filter(l => l.level === logFilter);

  return (
    <div className="w-full h-full overflow-y-auto bg-[#050810] p-6">
      {/* Header */}
      <div className="mb-6">
        <h2 className="text-xl font-bold text-white flex items-center gap-2">
          <span>📈</span> Observability
        </h2>
        <p className="text-xs text-slate-500 mt-1">Logs, metrics, traces, and health monitoring across all systems</p>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-1 mb-4 bg-[#0d1320] border border-white/5 rounded-lg p-1 w-fit">
        {(['services', 'logs', 'traces'] as const).map(tab => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={`px-4 py-1.5 rounded-md text-xs font-medium transition-all ${
              activeTab === tab ? 'bg-cyan-500/15 text-cyan-400' : 'text-slate-400 hover:text-white'
            }`}
          >
            {tab.charAt(0).toUpperCase() + tab.slice(1)}
          </button>
        ))}
      </div>

      {activeTab === 'services' && (
        <div className="bg-[#0d1320] border border-white/5 rounded-xl overflow-hidden">
          <table className="w-full">
            <thead>
              <tr className="border-b border-white/5">
                <th className="text-left text-[10px] text-slate-500 uppercase tracking-wider px-4 py-3">Service</th>
                <th className="text-left text-[10px] text-slate-500 uppercase tracking-wider px-4 py-3">Status</th>
                <th className="text-left text-[10px] text-slate-500 uppercase tracking-wider px-4 py-3">Latency</th>
                <th className="text-left text-[10px] text-slate-500 uppercase tracking-wider px-4 py-3">RPS</th>
                <th className="text-left text-[10px] text-slate-500 uppercase tracking-wider px-4 py-3">Error Rate</th>
                <th className="text-left text-[10px] text-slate-500 uppercase tracking-wider px-4 py-3">CPU</th>
                <th className="text-left text-[10px] text-slate-500 uppercase tracking-wider px-4 py-3">Memory</th>
              </tr>
            </thead>
            <tbody>
              {services.map(svc => (
                <tr key={svc.name} className="border-b border-white/5 hover:bg-white/[0.02] transition-colors">
                  <td className="px-4 py-2.5">
                    <div className="flex items-center gap-2">
                      <span className={`text-[9px] px-1.5 py-0.5 rounded ${
                        svc.type === 'core' ? 'bg-purple-500/10 text-purple-400' :
                        svc.type === 'agent' ? 'bg-cyan-500/10 text-cyan-400' :
                        svc.type === 'data' ? 'bg-emerald-500/10 text-emerald-400' :
                        'bg-amber-500/10 text-amber-400'
                      }`}>{svc.type}</span>
                      <span className="text-xs text-white">{svc.name}</span>
                    </div>
                  </td>
                  <td className="px-4 py-2.5">
                    <div className="flex items-center gap-1.5">
                      <div className={`w-1.5 h-1.5 rounded-full ${
                        svc.status === 'healthy' ? 'bg-emerald-400' :
                        svc.status === 'active' ? 'bg-cyan-400' :
                        svc.status === 'processing' ? 'bg-amber-400 animate-pulse' :
                        svc.status === 'degraded' ? 'bg-amber-400' : 'bg-red-400'
                      }`} />
                      <span className="text-xs text-slate-300 capitalize">{svc.status}</span>
                    </div>
                  </td>
                  <td className="px-4 py-2.5 text-xs text-slate-300 font-mono">{svc.latency}</td>
                  <td className="px-4 py-2.5 text-xs text-slate-300 font-mono">{svc.rps}</td>
                  <td className="px-4 py-2.5">
                    <span className={`text-xs font-mono ${parseFloat(svc.errors) > 1 ? 'text-red-400' : parseFloat(svc.errors) > 0.05 ? 'text-amber-400' : 'text-emerald-400'}`}>
                      {svc.errors}
                    </span>
                  </td>
                  <td className="px-4 py-2.5">
                    <div className="flex items-center gap-2">
                      <div className="w-12 h-1.5 bg-white/5 rounded-full overflow-hidden">
                        <div className={`h-full rounded-full ${svc.cpu > 80 ? 'bg-red-400' : svc.cpu > 60 ? 'bg-amber-400' : 'bg-emerald-400'}`} style={{ width: `${svc.cpu}%` }} />
                      </div>
                      <span className="text-[10px] text-slate-400 font-mono">{svc.cpu}%</span>
                    </div>
                  </td>
                  <td className="px-4 py-2.5">
                    <div className="flex items-center gap-2">
                      <div className="w-12 h-1.5 bg-white/5 rounded-full overflow-hidden">
                        <div className={`h-full rounded-full ${svc.mem > 85 ? 'bg-red-400' : svc.mem > 70 ? 'bg-amber-400' : 'bg-cyan-400'}`} style={{ width: `${svc.mem}%` }} />
                      </div>
                      <span className="text-[10px] text-slate-400 font-mono">{svc.mem}%</span>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {activeTab === 'logs' && (
        <div>
          {/* Log filters */}
          <div className="flex items-center gap-2 mb-3">
            {(['all', 'error', 'warn', 'info'] as const).map(level => (
              <button
                key={level}
                onClick={() => setLogFilter(level)}
                className={`px-3 py-1 rounded text-[10px] font-medium transition-all ${
                  logFilter === level
                    ? level === 'error' ? 'bg-red-500/15 text-red-400 border border-red-500/30' :
                      level === 'warn' ? 'bg-amber-500/15 text-amber-400 border border-amber-500/30' :
                      level === 'info' ? 'bg-blue-500/15 text-blue-400 border border-blue-500/30' :
                      'bg-white/10 text-white border border-white/20'
                    : 'bg-white/5 text-slate-400 border border-white/5'
                }`}
              >
                {level.toUpperCase()}
              </button>
            ))}
          </div>

          {/* Log entries */}
          <div className="bg-[#0d1320] border border-white/5 rounded-xl overflow-hidden font-mono">
            {filteredLogs.map((log, i) => (
              <div key={i} className="flex items-start gap-3 px-4 py-2 border-b border-white/5 last:border-0 hover:bg-white/[0.02]">
                <span className="text-[10px] text-slate-600 shrink-0 pt-0.5">{log.time}</span>
                <span className={`text-[10px] px-1.5 py-0.5 rounded shrink-0 font-bold ${
                  log.level === 'error' ? 'bg-red-500/10 text-red-400' :
                  log.level === 'warn' ? 'bg-amber-500/10 text-amber-400' :
                  'bg-blue-500/10 text-blue-400'
                }`}>
                  {log.level.toUpperCase()}
                </span>
                <span className="text-[10px] text-purple-400 shrink-0 pt-0.5">[{log.service}]</span>
                <span className="text-[10px] text-slate-300 pt-0.5">{log.message}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {activeTab === 'traces' && (
        <div className="bg-[#0d1320] border border-white/5 rounded-xl p-6">
          <div className="text-center py-12">
            <div className="text-4xl mb-3">🔍</div>
            <h3 className="text-sm font-semibold text-white mb-1">Distributed Tracing</h3>
            <p className="text-xs text-slate-500 mb-4">Full request tracing across all services</p>
            <div className="max-w-md mx-auto space-y-2">
              <div className="flex items-center gap-2 text-xs">
                <div className="w-2 h-2 rounded-full bg-cyan-400" />
                <span className="text-slate-400 w-32">orchestrator.route()</span>
                <div className="flex-1 h-1.5 bg-cyan-500/20 rounded" style={{ width: '100%' }}>
                  <div className="h-full bg-cyan-500/60 rounded" style={{ width: '100%' }} />
                </div>
                <span className="text-[10px] text-slate-500">45ms</span>
              </div>
              <div className="flex items-center gap-2 text-xs ml-4">
                <div className="w-2 h-2 rounded-full bg-purple-400" />
                <span className="text-slate-400 w-32">agent.process()</span>
                <div className="flex-1 h-1.5 bg-purple-500/20 rounded">
                  <div className="h-full bg-purple-500/60 rounded" style={{ width: '60%' }} />
                </div>
                <span className="text-[10px] text-slate-500">28ms</span>
              </div>
              <div className="flex items-center gap-2 text-xs ml-8">
                <div className="w-2 h-2 rounded-full bg-emerald-400" />
                <span className="text-slate-400 w-32">llm.generate()</span>
                <div className="flex-1 h-1.5 bg-emerald-500/20 rounded">
                  <div className="h-full bg-emerald-500/60 rounded" style={{ width: '80%' }} />
                </div>
                <span className="text-[10px] text-slate-500">22ms</span>
              </div>
              <div className="flex items-center gap-2 text-xs ml-8">
                <div className="w-2 h-2 rounded-full bg-amber-400" />
                <span className="text-slate-400 w-32">db.query()</span>
                <div className="flex-1 h-1.5 bg-amber-500/20 rounded">
                  <div className="h-full bg-amber-500/60 rounded" style={{ width: '20%' }} />
                </div>
                <span className="text-[10px] text-slate-500">5ms</span>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
