import { useState } from 'react';
import { approvalRequests } from '../data';
import { ApprovalRequest } from '../types';

export default function ApprovalsView() {
  const [requests, setRequests] = useState<ApprovalRequest[]>(approvalRequests);

  const handleApprove = (id: string) => {
    setRequests(prev => prev.map(r => r.id === id ? { ...r, status: 'approved' as const } : r));
  };

  const handleDeny = (id: string) => {
    setRequests(prev => prev.map(r => r.id === id ? { ...r, status: 'denied' as const } : r));
  };

  const pending = requests.filter(r => r.status === 'pending');
  const resolved = requests.filter(r => r.status !== 'pending');

  const getRiskColor = (risk: number) => {
    switch (risk) {
      case 0: return 'text-emerald-400 bg-emerald-500/10';
      case 1: return 'text-blue-400 bg-blue-500/10';
      case 2: return 'text-amber-400 bg-amber-500/10';
      case 3: return 'text-red-400 bg-red-500/10';
      default: return 'text-slate-400 bg-slate-500/10';
    }
  };

  const getRiskLabel = (risk: number) => {
    switch (risk) {
      case 0: return 'READ ONLY';
      case 1: return 'SAFE WRITE';
      case 2: return 'EXTERNAL ACTION';
      case 3: return 'HIGH RISK';
      default: return 'UNKNOWN';
    }
  };

  return (
    <div className="w-full h-full overflow-y-auto bg-[#050810] p-6">
      {/* Header */}
      <div className="mb-6">
        <h2 className="text-xl font-bold text-white flex items-center gap-2">
          <span>✅</span> Human Approval Engine
        </h2>
        <p className="text-xs text-slate-500 mt-1">Every high-risk action requires explicit human approval. Silence never means approval.</p>
      </div>

      {/* Risk Level Legend */}
      <div className="bg-[#0d1320] border border-white/5 rounded-xl p-4 mb-6">
        <h3 className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-3">Risk Classification</h3>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          <div className="flex items-center gap-2">
            <span className={`text-[10px] px-2 py-0.5 rounded font-bold ${getRiskColor(0)}`}>L0</span>
            <div>
              <div className="text-[10px] text-white">Read Only</div>
              <div className="text-[9px] text-slate-500">Auto-approved</div>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <span className={`text-[10px] px-2 py-0.5 rounded font-bold ${getRiskColor(1)}`}>L1</span>
            <div>
              <div className="text-[10px] text-white">Safe Write</div>
              <div className="text-[9px] text-slate-500">Policy-based</div>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <span className={`text-[10px] px-2 py-0.5 rounded font-bold ${getRiskColor(2)}`}>L2</span>
            <div>
              <div className="text-[10px] text-white">External Action</div>
              <div className="text-[9px] text-slate-500">Needs approval</div>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <span className={`text-[10px] px-2 py-0.5 rounded font-bold ${getRiskColor(3)}`}>L3</span>
            <div>
              <div className="text-[10px] text-white">High Risk</div>
              <div className="text-[9px] text-slate-500">Always ask</div>
            </div>
          </div>
        </div>
      </div>

      {/* Pending Approvals */}
      {pending.length > 0 && (
        <div className="mb-6">
          <h3 className="text-sm font-semibold text-amber-400 mb-3 flex items-center gap-2">
            <div className="w-2 h-2 rounded-full bg-amber-400 animate-pulse" />
            Pending Approval ({pending.length})
          </h3>
          <div className="space-y-4">
            {pending.map(req => (
              <div key={req.id} className="bg-[#0d1320] border border-amber-500/20 rounded-xl p-5">
                <div className="flex items-start justify-between mb-4">
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      <span className={`text-[10px] px-2 py-0.5 rounded font-bold ${getRiskColor(req.risk)}`}>
                        {getRiskLabel(req.risk)}
                      </span>
                      <span className="text-[10px] text-slate-500">{req.timestamp}</span>
                    </div>
                    <h4 className="text-sm font-bold text-white">{req.action}</h4>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mb-4">
                  <div className="space-y-2">
                    <div>
                      <span className="text-[10px] text-slate-500">System:</span>
                      <span className="text-xs text-slate-300 ml-2">{req.system}</span>
                    </div>
                    <div>
                      <span className="text-[10px] text-slate-500">Reason:</span>
                      <span className="text-xs text-slate-300 ml-2">{req.reason}</span>
                    </div>
                    <div>
                      <span className="text-[10px] text-slate-500">Impact:</span>
                      <span className="text-xs text-slate-300 ml-2">{req.impact}</span>
                    </div>
                  </div>
                  <div className="space-y-2">
                    <div>
                      <span className="text-[10px] text-slate-500">Cost:</span>
                      <span className="text-xs text-white ml-2 font-medium">{req.cost || '$0.00'}</span>
                    </div>
                    <div>
                      <span className="text-[10px] text-slate-500">Rollback:</span>
                      <span className="text-xs text-slate-300 ml-2">{req.rollback}</span>
                    </div>
                    <div>
                      <span className="text-[10px] text-slate-500">Requested by:</span>
                      <span className="text-xs text-slate-300 ml-2">{req.requestedBy}</span>
                    </div>
                  </div>
                </div>

                <div className="bg-black/30 rounded-lg p-2.5 mb-4">
                  <span className="text-[10px] text-slate-500">Exact Action:</span>
                  <code className="text-[10px] text-cyan-400 ml-2 font-mono">{req.exactAction}</code>
                </div>

                <div className="flex items-center gap-3">
                  <button
                    onClick={() => handleApprove(req.id)}
                    className="px-4 py-2 bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 rounded-lg text-xs font-bold hover:bg-emerald-500/25 transition-all"
                  >
                    ✓ APPROVE
                  </button>
                  <button
                    onClick={() => handleDeny(req.id)}
                    className="px-4 py-2 bg-red-500/15 text-red-400 border border-red-500/30 rounded-lg text-xs font-bold hover:bg-red-500/25 transition-all"
                  >
                    ✕ DENY
                  </button>
                  <button className="px-4 py-2 bg-white/5 text-slate-400 border border-white/10 rounded-lg text-xs hover:bg-white/10 transition-all ml-auto">
                    Request More Info
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Resolved */}
      {resolved.length > 0 && (
        <div>
          <h3 className="text-sm font-semibold text-slate-400 mb-3">Recently Resolved</h3>
          <div className="space-y-2">
            {resolved.map(req => (
              <div key={req.id} className="bg-[#0d1320] border border-white/5 rounded-lg p-3 flex items-center gap-3">
                <span className={`text-lg ${req.status === 'approved' ? '' : ''}`}>
                  {req.status === 'approved' ? '✅' : '❌'}
                </span>
                <div className="flex-1">
                  <div className="text-xs text-white">{req.action}</div>
                  <div className="text-[10px] text-slate-500">{req.system} • {req.timestamp}</div>
                </div>
                <span className={`text-[10px] px-2 py-0.5 rounded font-bold ${getRiskColor(req.risk)}`}>
                  {getRiskLabel(req.risk)}
                </span>
                <span className={`text-[10px] font-bold ${req.status === 'approved' ? 'text-emerald-400' : 'text-red-400'}`}>
                  {req.status.toUpperCase()}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
