import React, { useState } from 'react';
import { 
  ShieldCheck, 
  Check, 
  X, 
  Fingerprint, 
  Terminal, 
  CircleDot, 
  Clock, 
  ShieldAlert
} from 'lucide-react';
import { jarvisAudio } from '../utils/audioSynthesizer';

import { useAuth } from '../context/AuthContext';

export interface PendingAction {
  id: string;
  title: string;
  description: string;
  targetDevice: string;
  category: 'system' | 'code' | 'satellite' | 'hardware' | 'network';
  riskLevel: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  status: 'PENDING_MASTER_APPROVAL' | 'APPROVED' | 'DENIED' | 'EXECUTED';
  proposedAt: string;
  details: Record<string, string>;
  commandPayload?: string;
}

interface AskBeforeDoModalProps {
  isOpen: boolean;
  onClose: () => void;
  actions: PendingAction[];
  onDecideAction: (id: string, decision: 'APPROVE' | 'DENY') => Promise<void>;
  onApproveAll?: () => Promise<void>;
}

export const AskBeforeDoModal: React.FC<AskBeforeDoModalProps> = ({
  isOpen,
  onClose,
  actions,
  onDecideAction,
  onApproveAll,
}) => {
  const { user, isMaster, sovereignEmail } = useAuth();
  const [selectedActionId, setSelectedActionId] = useState<string | null>(null);
  const [authWarning, setAuthWarning] = useState<string | null>(null);

  if (!isOpen) return null;

  const pendingList = actions.filter(a => a.status === 'PENDING_MASTER_APPROVAL');
  const historyList = actions.filter(a => a.status !== 'PENDING_MASTER_APPROVAL');

  const selectedAction = actions.find(a => a.id === selectedActionId) || pendingList[0] || actions[0];

  const handleDecision = async (id: string, decision: 'APPROVE' | 'DENY') => {
    // Strict sovereign email gate
    if (user && !isMaster) {
      setAuthWarning(`Sovereign authority denied. Only ${sovereignEmail} is authorized to approve system commands. You are signed in as ${user.email}.`);
      jarvisAudio.playSound('alert');
      jarvisAudio.speakJarvis(`Authorization denied. Only ${sovereignEmail} holds sovereign command authority.`);
      return;
    }

    setAuthWarning(null);
    if (decision === 'APPROVE') {
      jarvisAudio.playSound('confirm');
      jarvisAudio.speakJarvis('Command approved by Master Leo. Executing across the ecosystem now.');
    } else {
      jarvisAudio.playSound('alert');
      jarvisAudio.speakJarvis('Command aborted by Master Leo. Taking no further action, sir.');
    }
    await onDecideAction(id, decision);
  };

  const handleApproveAll = async () => {
    if (user && !isMaster) {
      setAuthWarning(`Sovereign authority denied. Only ${sovereignEmail} is authorized to approve system commands.`);
      jarvisAudio.playSound('alert');
      return;
    }
    setAuthWarning(null);
    jarvisAudio.playSound('confirm');
    jarvisAudio.speakJarvis('All pending sovereign commands authorized and executed across the ecosystem.');
    if (onApproveAll) {
      await onApproveAll();
    } else {
      for (const act of pendingList) {
        await onDecideAction(act.id, 'APPROVE');
      }
    }
  };

  const getRiskBadge = (risk: PendingAction['riskLevel']) => {
    switch (risk) {
      case 'CRITICAL':
        return 'text-rose-400 bg-rose-950/50 border-rose-500/40';
      case 'HIGH':
        return 'text-amber-400 bg-amber-950/50 border-amber-500/40';
      case 'MEDIUM':
        return 'text-sky-400 bg-sky-950/50 border-sky-500/40';
      default:
        return 'text-emerald-400 bg-emerald-950/50 border-emerald-500/40';
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
      <div className="clean-panel p-6 rounded-xl w-full max-w-4xl max-h-[90vh] overflow-y-auto flex flex-col gap-5 border border-white/10 shadow-2xl">
        {/* Modal Header */}
        <div className="flex items-center justify-between border-b border-white/[0.08] pb-4">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-lg bg-amber-500/10 border border-amber-500/20">
              <ShieldAlert className="w-5 h-5 text-amber-400" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-[10px] font-mono font-medium px-2 py-0.5 rounded bg-white/[0.04] text-neutral-300 border border-white/[0.08]">
                  PROTOCOL: ASK BEFORE DO
                </span>
                <span className="text-neutral-500">·</span>
                <span className="text-xs text-neutral-400">
                  Sovereign Master: Leo (Adwaith Das)
                </span>
              </div>
              <h2 className="text-base font-semibold text-white tracking-tight mt-1">
                Sovereign Action Authorization Buffer
              </h2>
            </div>
          </div>

          <button
            onClick={onClose}
            className="text-neutral-400 hover:text-white text-xs px-2.5 py-1.5 rounded-lg bg-white/[0.04] border border-white/[0.08] transition-colors"
          >
            Close
          </button>
        </div>

        {/* Master Protocol Declaration */}
        <div className="p-3.5 rounded-lg bg-black/40 border border-white/[0.06] flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2 text-neutral-300">
            <Fingerprint className="w-4 h-4 text-neutral-400 shrink-0" />
            <span>
              &ldquo;Without my command, it will never take a step.&rdquo; Every system modification requires explicit Master Leo confirmation.
            </span>
          </div>

          {pendingList.length > 0 && (
            <button
              onClick={handleApproveAll}
              className="shrink-0 flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-950/60 border border-emerald-500/40 text-emerald-300 text-xs font-medium hover:bg-emerald-900/70 transition-colors"
            >
              <Check className="w-3.5 h-3.5 text-emerald-400" />
              <span>Authorize &amp; Execute All ({pendingList.length})</span>
            </button>
          )}
        </div>

        {authWarning && (
          <div className="p-3 rounded-lg bg-rose-950/60 border border-rose-500/50 text-rose-200 text-xs font-mono flex items-center gap-2">
            <ShieldAlert className="w-4 h-4 text-rose-400 shrink-0" />
            <span>{authWarning}</span>
          </div>
        )}

        {/* Main Content Area */}
        {pendingList.length === 0 && historyList.length === 0 ? (
          <div className="p-10 text-center text-neutral-400 space-y-2">
            <ShieldCheck className="w-9 h-9 text-emerald-400 mx-auto" />
            <p className="text-sm text-white font-medium">
              All Systems Standby &amp; Authorized
            </p>
            <p className="text-xs text-neutral-500">
              Jarvis is awaiting your direct instructions, Master Leo. No unauthorized actions are pending.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {/* Left Column: Action List */}
            <div className="space-y-2.5">
              <span className="text-[11px] font-mono text-neutral-400 uppercase tracking-wider block">
                Pending Actions ({pendingList.length})
              </span>

              {pendingList.map(action => (
                <div
                  key={action.id}
                  onClick={() => setSelectedActionId(action.id)}
                  className={`p-3 rounded-lg border transition-colors cursor-pointer ${
                    selectedAction?.id === action.id
                      ? 'bg-white/[0.08] border-white/30 text-white'
                      : 'bg-white/[0.02] border-white/[0.06] hover:border-white/15 text-neutral-300'
                  }`}
                >
                  <div className="flex items-center justify-between gap-1 mb-1">
                    <span className={`px-1.5 py-0.5 rounded text-[9px] font-mono font-medium border ${getRiskBadge(action.riskLevel)}`}>
                      {action.riskLevel}
                    </span>
                    <span className="text-[10px] text-neutral-500 font-mono">
                      {action.proposedAt}
                    </span>
                  </div>
                  <h4 className="text-xs font-medium text-white line-clamp-1">
                    {action.title}
                  </h4>
                  <span className="text-[10px] text-neutral-400 font-mono block mt-1">
                    Target: {action.targetDevice}
                  </span>
                </div>
              ))}

              {/* History list */}
              {historyList.length > 0 && (
                <div className="pt-3 border-t border-white/[0.08]">
                  <span className="text-[11px] font-mono text-neutral-500 uppercase tracking-wider block mb-2">
                    Audit History ({historyList.length})
                  </span>
                  <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1">
                    {historyList.map(action => (
                      <div
                        key={action.id}
                        onClick={() => setSelectedActionId(action.id)}
                        className={`p-2 rounded-lg border text-xs cursor-pointer ${
                          selectedAction?.id === action.id
                            ? 'bg-white/[0.06] border-white/20'
                            : 'bg-white/[0.01] border-white/[0.04] opacity-70'
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-[10px] text-neutral-300 truncate max-w-[150px]">
                            {action.title}
                          </span>
                          <span className={`text-[9px] font-mono font-medium ${
                            action.status === 'APPROVED' || action.status === 'EXECUTED' ? 'text-emerald-400' : 'text-rose-400'
                          }`}>
                            {action.status}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Right Column: Selected Action Inspection & Approval Controls */}
            {selectedAction && (
              <div className="md:col-span-2 p-5 rounded-xl bg-black/40 border border-white/[0.08] space-y-4 flex flex-col justify-between">
                <div className="space-y-3">
                  <div className="flex items-center justify-between border-b border-white/[0.08] pb-3">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className={`px-2 py-0.5 rounded text-[10px] font-mono font-medium border ${getRiskBadge(selectedAction.riskLevel)}`}>
                          Risk: {selectedAction.riskLevel}
                        </span>
                        <span className="text-xs text-neutral-400 font-mono">
                          Target: {selectedAction.targetDevice}
                        </span>
                      </div>
                      <h3 className="text-sm font-semibold text-white mt-1">
                        {selectedAction.title}
                      </h3>
                    </div>

                    <span className={`px-2.5 py-1 rounded-lg text-xs font-mono font-medium border ${
                      selectedAction.status === 'PENDING_MASTER_APPROVAL'
                        ? 'bg-amber-950/60 text-amber-300 border-amber-500/40'
                        : selectedAction.status === 'EXECUTED' || selectedAction.status === 'APPROVED'
                        ? 'bg-emerald-950/60 text-emerald-300 border-emerald-500/40'
                        : 'bg-rose-950/60 text-rose-300 border-rose-500/40'
                    }`}>
                      {selectedAction.status.replace(/_/g, ' ')}
                    </span>
                  </div>

                  <p className="text-xs text-neutral-300 leading-relaxed">
                    {selectedAction.description}
                  </p>

                  {/* Details parameters */}
                  <div className="grid grid-cols-2 gap-2 text-xs font-mono">
                    {Object.entries(selectedAction.details).map(([k, v]) => (
                      <div key={k} className="p-2.5 rounded-lg bg-black/40 border border-white/[0.06]">
                        <span className="text-[10px] text-neutral-500 block">{k}</span>
                        <span className="text-xs text-neutral-200 font-medium">{v}</span>
                      </div>
                    ))}
                  </div>

                  {/* CLI Command Payload */}
                  {selectedAction.commandPayload && (
                    <div className="p-3 rounded-lg bg-black/50 border border-white/[0.06]">
                      <span className="text-[10px] font-mono text-neutral-400 flex items-center gap-1.5 mb-1">
                        <Terminal className="w-3.5 h-3.5 text-neutral-400" />
                        <span>Command Execution Payload:</span>
                      </span>
                      <code className="text-xs font-mono text-emerald-400 block bg-black/60 p-2 rounded border border-white/10 break-all">
                        {selectedAction.commandPayload}
                      </code>
                    </div>
                  )}
                </div>

                {/* Master Decision Buttons */}
                {selectedAction.status === 'PENDING_MASTER_APPROVAL' ? (
                  <div className="pt-4 border-t border-white/[0.08] flex items-center justify-end gap-2.5">
                    <button
                      onClick={() => handleDecision(selectedAction.id, 'DENY')}
                      className="px-3.5 py-2 rounded-lg bg-rose-950/50 border border-rose-500/30 text-rose-300 text-xs font-medium hover:bg-rose-900/60 flex items-center gap-2 transition-colors"
                    >
                      <X className="w-3.5 h-3.5" />
                      <span>Halt &amp; Abort</span>
                    </button>

                    <button
                      onClick={() => handleDecision(selectedAction.id, 'APPROVE')}
                      className="px-4 py-2 rounded-lg bg-emerald-950/60 border border-emerald-500/40 text-emerald-300 text-xs font-medium hover:bg-emerald-900/70 flex items-center gap-2 transition-colors"
                    >
                      <Check className="w-3.5 h-3.5" />
                      <span>Master Leo: Authorize &amp; Execute</span>
                    </button>
                  </div>
                ) : (
                  <div className="pt-4 border-t border-white/[0.08] text-xs font-mono text-neutral-400 flex items-center gap-2">
                    <Clock className="w-3.5 h-3.5 text-neutral-500" />
                    <span>Decision already logged into Sovereign ledger.</span>
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
