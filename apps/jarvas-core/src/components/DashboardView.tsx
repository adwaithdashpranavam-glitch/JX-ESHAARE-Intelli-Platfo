import { systemMetrics, agents, auditLog } from '../data';

export default function DashboardView() {
  const healthyAgents = agents.filter(a => a.status === 'active' || a.status === 'processing').length;
  const totalTasks = agents.reduce((sum, a) => sum + a.tasksCompleted, 0);
  const pendingApprovals = 3;

  return (
    <div className="w-full h-full overflow-y-auto bg-[#050810] p-6">
      {/* Header */}
      <div className="mb-6">
        <h2 className="text-xl font-bold text-white flex items-center gap-2">
          <span>📊</span> Admin Control Center
        </h2>
        <p className="text-xs text-slate-500 mt-1">Real-time overview of all systems, agents, and operations</p>
      </div>

      {/* Top Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-3 mb-6">
        <StatCard icon="🤖" label="Active Agents" value={`${healthyAgents}/${agents.length}`} color="emerald" />
        <StatCard icon="⚡" label="Tasks Completed" value={totalTasks.toLocaleString()} color="cyan" />
        <StatCard icon="✅" label="Pending Approvals" value={String(pendingApprovals)} color="amber" />
        <StatCard icon="🌐" label="API Calls/min" value="12.4k" color="blue" />
        <StatCard icon="💰" label="Cost Today" value="$284.50" color="purple" />
        <StatCard icon="🛡️" label="Security Alerts" value="0" color="emerald" />
      </div>

      {/* Metrics Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 mb-6">
        {systemMetrics.map(metric => (
          <div key={metric.name} className="bg-[#0d1320] border border-white/5 rounded-xl p-4">
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-2">
                <span className="text-lg">{metric.icon}</span>
                <span className="text-xs text-slate-400">{metric.name}</span>
              </div>
              <span className={`text-[10px] px-1.5 py-0.5 rounded ${metric.change > 0 ? 'bg-emerald-500/10 text-emerald-400' : 'bg-red-500/10 text-red-400'}`}>
                {metric.change > 0 ? '+' : ''}{metric.change}%
              </span>
            </div>
            <div className="text-xl font-bold text-white mb-2">{metric.value}</div>
            {/* Mini chart */}
            <div className="h-10 flex items-end gap-px">
              {metric.data.map((point, i) => (
                <div
                  key={i}
                  className="flex-1 rounded-t bg-gradient-to-t from-cyan-500/20 to-cyan-500/60"
                  style={{ height: `${(point.value / Math.max(...metric.data.map(d => d.value))) * 100}%` }}
                />
              ))}
            </div>
          </div>
        ))}
      </div>

      {/* Two column layout */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Recent Audit Log */}
        <div className="bg-[#0d1320] border border-white/5 rounded-xl p-4">
          <h3 className="text-sm font-semibold text-white mb-3 flex items-center gap-2">
            <span>📝</span> Recent Audit Log
          </h3>
          <div className="space-y-2">
            {auditLog.slice(0, 6).map(entry => (
              <div key={entry.id} className="flex items-center gap-3 py-1.5 border-b border-white/5 last:border-0">
                <span className="text-[10px] text-slate-600 font-mono w-14">{entry.timestamp}</span>
                <div className={`w-1.5 h-1.5 rounded-full ${
                  entry.status === 'success' ? 'bg-emerald-400' :
                  entry.status === 'failed' ? 'bg-red-400' :
                  entry.status === 'blocked' ? 'bg-amber-400' : 'bg-slate-500'
                }`} />
                <span className="text-xs text-slate-300 flex-1 truncate">{entry.action}</span>
                <span className="text-[10px] text-slate-500">{entry.agent}</span>
                {entry.risk >= 2 && (
                  <span className="text-[9px] bg-amber-500/10 text-amber-400 px-1 py-0.5 rounded">L{entry.risk}</span>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* System Health */}
        <div className="bg-[#0d1320] border border-white/5 rounded-xl p-4">
          <h3 className="text-sm font-semibold text-white mb-3 flex items-center gap-2">
            <span>🏥</span> System Health
          </h3>
          <div className="space-y-3">
            {[
              { name: 'Master Orchestrator', status: 'healthy', uptime: '99.97%', latency: '45ms' },
              { name: 'LLM Router', status: 'healthy', uptime: '99.99%', latency: '12ms' },
              { name: 'MCP Router', status: 'healthy', uptime: '99.95%', latency: '8ms' },
              { name: 'API Gateway', status: 'healthy', uptime: '99.98%', latency: '23ms' },
              { name: 'Event Bus', status: 'healthy', uptime: '100%', latency: '2ms' },
              { name: 'Database Cluster', status: 'healthy', uptime: '99.99%', latency: '5ms' },
              { name: 'Workflow Engine', status: 'degraded', uptime: '98.5%', latency: '120ms' },
              { name: 'Queue System', status: 'healthy', uptime: '99.99%', latency: '3ms' },
            ].map(sys => (
              <div key={sys.name} className="flex items-center justify-between py-1.5 border-b border-white/5 last:border-0">
                <div className="flex items-center gap-2">
                  <div className={`w-2 h-2 rounded-full ${
                    sys.status === 'healthy' ? 'bg-emerald-400' :
                    sys.status === 'degraded' ? 'bg-amber-400' : 'bg-red-400'
                  }`} />
                  <span className="text-xs text-slate-300">{sys.name}</span>
                </div>
                <div className="flex items-center gap-4">
                  <span className="text-[10px] text-slate-500">{sys.uptime}</span>
                  <span className="text-[10px] text-slate-400">{sys.latency}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

function StatCard({ icon, label, value, color }: { icon: string; label: string; value: string; color: string }) {
  const colorMap: Record<string, string> = {
    emerald: 'from-emerald-500/10 to-emerald-500/5 border-emerald-500/20',
    cyan: 'from-cyan-500/10 to-cyan-500/5 border-cyan-500/20',
    amber: 'from-amber-500/10 to-amber-500/5 border-amber-500/20',
    blue: 'from-blue-500/10 to-blue-500/5 border-blue-500/20',
    purple: 'from-purple-500/10 to-purple-500/5 border-purple-500/20',
    red: 'from-red-500/10 to-red-500/5 border-red-500/20',
  };

  return (
    <div className={`bg-gradient-to-br ${colorMap[color]} border rounded-xl p-3`}>
      <div className="flex items-center gap-1.5 mb-1">
        <span className="text-sm">{icon}</span>
        <span className="text-[10px] text-slate-400">{label}</span>
      </div>
      <div className="text-lg font-bold text-white">{value}</div>
    </div>
  );
}
