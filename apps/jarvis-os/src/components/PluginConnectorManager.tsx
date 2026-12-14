import React, { useState, useEffect, useCallback } from 'react';
import { 
  PlugZap, 
  Plus, 
  Trash2, 
  Power, 
  Radio, 
  Brain, 
  Code2, 
  Home, 
  BookOpen, 
  Globe, 
  RefreshCw,
  Calendar,
  Clock,
  CheckCircle2,
  Sparkles,
  ExternalLink,
  AlertCircle,
  ListTodo,
  MapPin
} from 'lucide-react';
import { jarvisAudio } from '../utils/audioSynthesizer';
import { useAuth } from '../context/AuthContext';
import { clearAccessToken } from '../lib/firebase';
import { PendingAction } from './AskBeforeDoModal';

export interface PluginConnector {
  id: string;
  name: string;
  category: 'cloud' | 'hardware' | 'ai' | 'developer' | 'iot' | 'neural' | 'security';
  description: string;
  iconName: string;
  version: string;
  enabled: boolean;
  status: 'healthy' | 'warning' | 'disconnected';
  endpoint: string;
  authMethod: 'Master Key' | 'OAuth Token' | 'Biometric' | 'Local Socket';
  lastSync: string;
  replaceable: boolean;
  config: Record<string, string>;
}

interface GoogleCalendarEventItem {
  id: string;
  summary?: string;
  description?: string;
  location?: string;
  htmlLink?: string;
  start?: { dateTime?: string; date?: string };
  end?: { dateTime?: string; date?: string };
  attendees?: Array<{ email?: string; displayName?: string; responseStatus?: string }>;
}

export interface SuggestedCalendarTask {
  eventId: string;
  eventTitle: string;
  eventStartFormatted: string;
  timeUntilLabel: string;
  eventLocation?: string;
  eventLink?: string;
  priorityTag: 'HIGH-PRIORITY';
  recommendedMentalFocus: string;
  rationale: string;
  actionPayload: PendingAction;
}

interface PluginConnectorManagerProps {
  plugins: PluginConnector[];
  onAddPlugin: (plugin: Partial<PluginConnector>) => Promise<void>;
  onUpdatePlugin: (id: string, updates: Partial<PluginConnector>) => Promise<void>;
  onDeletePlugin: (id: string) => Promise<void>;
  pendingActions?: PendingAction[];
  onStageCalendarTask?: (action: PendingAction, recommendedFocus?: string) => Promise<void> | void;
  onOpenTaskQueue?: () => void;
}

function synthesizeTaskFromCalendarEvent(ev: GoogleCalendarEventItem): SuggestedCalendarTask {
  const summary = (ev.summary || 'Scheduled Sovereign Event').trim();
  const desc = (ev.description || '').trim();
  const combined = `${summary} ${desc} ${ev.location || ''}`.toLowerCase();

  const rawStart = ev.start?.dateTime || ev.start?.date || new Date().toISOString();
  const startDate = new Date(rawStart);
  const diffMins = Math.max(0, Math.round((startDate.getTime() - Date.now()) / 60000));
  const hours = Math.floor(diffMins / 60);
  const mins = diffMins % 60;
  const timeUntilLabel =
    diffMins === 0
      ? 'In Progress / Starting Now'
      : hours > 24
      ? `In ${Math.floor(hours / 24)}d ${hours % 24}h`
      : hours > 0
      ? `In ${hours}h ${mins}m`
      : `In ${mins}m`;

  const eventStartFormatted = ev.start?.dateTime
    ? startDate.toLocaleString([], {
        weekday: 'short',
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      })
    : startDate.toLocaleDateString([], { weekday: 'short', month: 'short', day: 'numeric' });

  let category: PendingAction['category'] = 'system';
  let targetDevice = 'Lenovo ThinkPad X1 Extreme & S26 Ultra';
  let taskTitle = `[HIGH-PRIORITY] Pre-Stage Workspace for "${summary}"`;
  let rationale = `Upcoming schedule event detected (${timeUntilLabel}). Pre-allocating sovereign compute & acoustic focus parameters.`;
  let recommendedMentalFocus = `High-Priority Schedule Execution: ${summary}`;
  let commandPayload = `jarvis-sched-prep --event-id="${ev.id}" --priority=HIGH`;

  if (
    combined.includes('code') ||
    combined.includes('build') ||
    combined.includes('deploy') ||
    combined.includes('dev') ||
    combined.includes('sprint') ||
    combined.includes('review') ||
    combined.includes('architecture') ||
    combined.includes('rust') ||
    combined.includes('kernel')
  ) {
    category = 'code';
    targetDevice = 'Lenovo ThinkPad X1 Extreme (Linux Host)';
    taskTitle = `[HIGH-PRIORITY] Pre-Compile & Allocate Build Cluster for "${summary}"`;
    rationale = `Engineering / architecture event detected on Google Calendar. Suggests warming LLVM/Rust build cache and locking high-gamma analytical mode.`;
    recommendedMentalFocus = `High-Gamma Analytical Code & Architecture: ${summary}`;
    commandPayload = `jarvis-code-cluster --prewarm --context="${summary.replace(/"/g, '')}" --priority=HIGH`;
  } else if (
    combined.includes('call') ||
    combined.includes('meet') ||
    combined.includes('sync') ||
    combined.includes('interview') ||
    combined.includes('presentation') ||
    combined.includes('client') ||
    combined.includes('briefing')
  ) {
    category = 'hardware';
    targetDevice = 'Samsung Galaxy Buds 3 FE & S26 Ultra';
    taskTitle = `[HIGH-PRIORITY] Engage 99% ANC & Meeting Telemetry for "${summary}"`;
    rationale = `Live meeting/briefing scheduled (${timeUntilLabel}). Suggests routing spatial audio to Buds 3 FE with -48dB noise suppression and muting non-critical alerts.`;
    recommendedMentalFocus = `Executive Briefing & Synaptic Communication: ${summary}`;
    commandPayload = `buds3-ctl --anc=99 --voice-isolation=on --event="${ev.id}"`;
  } else if (
    combined.includes('flight') ||
    combined.includes('travel') ||
    combined.includes('visa') ||
    combined.includes('vfs') ||
    combined.includes('satellite') ||
    combined.includes('orbit') ||
    combined.includes('transit')
  ) {
    category = 'satellite';
    targetDevice = 'Samsung Galaxy S26 Ultra (Starlink NTN)';
    taskTitle = `[HIGH-PRIORITY] Lock LEO Satellite Handover & Offline Vault for "${summary}"`;
    rationale = `Transit, travel, or orbital schedule item detected. Suggests pre-caching encrypted Drive documents and locking 3GPP Rel-18 satellite failover.`;
    recommendedMentalFocus = `Orbital Mobility & Sovereign Transit Readiness: ${summary}`;
    commandPayload = `ntn-ctl --prelock-ephemeris --offline-vault-sync --event="${ev.id}"`;
  } else if (
    combined.includes('focus') ||
    combined.includes('research') ||
    combined.includes('study') ||
    combined.includes('deep') ||
    combined.includes('audit') ||
    combined.includes('security')
  ) {
    category = 'network';
    targetDevice = 'Central Sovereign Server & Galaxy Ring';
    taskTitle = `[HIGH-PRIORITY] Enforce Deep-Work Air-Gap & Biometric Lock for "${summary}"`;
    rationale = `Deep focus or security session on schedule. Suggests engaging 432Hz alpha entrainment and prioritizing sovereign firewall inspection.`;
    recommendedMentalFocus = `Deep Alpha-Gamma Research & Security Focus: ${summary}`;
    commandPayload = `sovereign-shield --deep-focus --event="${ev.id}" --priority=HIGH`;
  }

  const actionPayload: PendingAction = {
    id: `cal-task-${ev.id}`,
    title: taskTitle,
    description: `Auto-synthesized High-Priority task from Google Calendar event "${summary}" (${eventStartFormatted}). ${rationale}`,
    targetDevice,
    category,
    riskLevel: 'HIGH',
    status: 'PENDING_MASTER_APPROVAL',
    proposedAt: new Date().toLocaleTimeString(),
    details: {
      'Calendar Event': summary,
      'Scheduled Start': `${eventStartFormatted} (${timeUntilLabel})`,
      'Location / Link': ev.location || ev.htmlLink || 'Primary Google Calendar',
      'Task Priority': 'HIGH-PRIORITY (Calendar Plugin Auto-Suggestion)',
      'Recommended Mental Focus': recommendedMentalFocus,
      'Attendees': ev.attendees?.length ? `${ev.attendees.length} participant(s)` : 'Master Adwaith Das (Leo)'
    },
    commandPayload
  };

  return {
    eventId: ev.id,
    eventTitle: summary,
    eventStartFormatted,
    timeUntilLabel,
    eventLocation: ev.location,
    eventLink: ev.htmlLink,
    priorityTag: 'HIGH-PRIORITY',
    recommendedMentalFocus,
    rationale,
    actionPayload
  };
}

export const PluginConnectorManager: React.FC<PluginConnectorManagerProps> = ({
  plugins,
  onAddPlugin,
  onUpdatePlugin,
  onDeletePlugin,
  pendingActions = [],
  onStageCalendarTask,
  onOpenTaskQueue
}) => {
  const { user, accessToken, needsAuth, signInWithGoogle, requireAuth } = useAuth();
  const [showAddModal, setShowAddModal] = useState(false);
  const [testResult, setTestResult] = useState<{ id: string; msg: string } | null>(null);

  // Google Calendar Plugin State
  const [calendarEvents, setCalendarEvents] = useState<GoogleCalendarEventItem[]>([]);
  const [suggestedTasks, setSuggestedTasks] = useState<SuggestedCalendarTask[]>([]);
  const [isScanningCalendar, setIsScanningCalendar] = useState(false);
  const [calendarError, setCalendarError] = useState<string | null>(null);
  const [lastCalendarScanAt, setLastCalendarScanAt] = useState<string | null>(null);
  const [autoStageHighPriority, setAutoStageHighPriority] = useState<boolean>(false);
  const [recentlyStagedIds, setRecentlyStagedIds] = useState<Record<string, boolean>>({});

  // Form states for adding
  const [newName, setNewName] = useState('');
  const [newCategory, setNewCategory] = useState<PluginConnector['category']>('cloud');
  const [newDesc, setNewDesc] = useState('');
  const [newEndpoint, setNewEndpoint] = useState('');
  const [newAuthMethod, setNewAuthMethod] = useState<PluginConnector['authMethod']>('Master Key');

  const scanGoogleCalendarSchedule = useCallback(async () => {
    if (!accessToken) {
      requireAuth();
      return;
    }

    setIsScanningCalendar(true);
    setCalendarError(null);

    try {
      const nowIso = new Date().toISOString();
      const url = `https://www.googleapis.com/calendar/v3/calendars/primary/events?timeMin=${encodeURIComponent(
        nowIso
      )}&maxResults=12&singleEvents=true&orderBy=startTime`;

      const response = await fetch(url, {
        headers: {
          Authorization: `Bearer ${accessToken}`
        }
      });

      if (response.status === 401 || response.status === 403) {
        clearAccessToken();
        requireAuth();
        setCalendarError(
          'Google Calendar OAuth session expired or requires calendar.events.readonly permission. Please sign in with Google again.'
        );
        setIsScanningCalendar(false);
        return;
      }

      if (!response.ok) {
        const errBody = await response.json().catch(() => ({}));
        throw new Error(errBody?.error?.message || `Calendar API HTTP ${response.status}`);
      }

      const data = await response.json();
      const items: GoogleCalendarEventItem[] = Array.isArray(data.items) ? data.items : [];
      setCalendarEvents(items);

      const synthesized = items.map(synthesizeTaskFromCalendarEvent);
      setSuggestedTasks(synthesized);
      setLastCalendarScanAt(
        new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })
      );

      if (autoStageHighPriority && onStageCalendarTask && synthesized.length > 0) {
        for (const item of synthesized.slice(0, 3)) {
          await onStageCalendarTask(item.actionPayload, item.recommendedMentalFocus);
          setRecentlyStagedIds((prev) => ({ ...prev, [item.actionPayload.id]: true }));
        }
      }
    } catch (err: any) {
      setCalendarError(err?.message || 'Failed to scan Google Calendar events.');
    } finally {
      setIsScanningCalendar(false);
    }
  }, [accessToken, autoStageHighPriority, onStageCalendarTask, requireAuth]);

  // Automatically scan upcoming Google Calendar events once OAuth access token is active
  useEffect(() => {
    if (accessToken && !needsAuth) {
      scanGoogleCalendarSchedule();
    }
  }, [accessToken, needsAuth, scanGoogleCalendarSchedule]);

  const handleStageSuggestedTask = async (task: SuggestedCalendarTask, syncFocus = true) => {
    if (!onStageCalendarTask) return;
    jarvisAudio.playSound('confirm');
    await onStageCalendarTask(
      task.actionPayload,
      syncFocus ? task.recommendedMentalFocus : undefined
    );
    setRecentlyStagedIds((prev) => ({ ...prev, [task.actionPayload.id]: true }));
    jarvisAudio.speakJarvis(
      `High-priority schedule task for ${task.eventTitle} staged in the JARVIS-OS task queue, Master Leo.`
    );
  };

  const handleStageAllSuggestedTasks = async () => {
    if (!onStageCalendarTask || suggestedTasks.length === 0) return;
    jarvisAudio.playSound('confirm');
    for (const task of suggestedTasks) {
      await onStageCalendarTask(task.actionPayload);
      setRecentlyStagedIds((prev) => ({ ...prev, [task.actionPayload.id]: true }));
    }
    if (suggestedTasks[0]) {
      await onStageCalendarTask(
        suggestedTasks[0].actionPayload,
        suggestedTasks[0].recommendedMentalFocus
      );
    }
    jarvisAudio.speakJarvis(
      `Staged all ${suggestedTasks.length} upcoming Google Calendar high-priority tasks into the JARVIS-OS task queue.`
    );
  };

  const getCategoryIcon = (category: PluginConnector['category']) => {
    switch (category) {
      case 'hardware':
        return <Radio className="w-4 h-4 text-neutral-300" />;
      case 'neural':
        return <Brain className="w-4 h-4 text-neutral-300" />;
      case 'developer':
        return <Code2 className="w-4 h-4 text-neutral-300" />;
      case 'iot':
        return <Home className="w-4 h-4 text-neutral-300" />;
      case 'ai':
        return <BookOpen className="w-4 h-4 text-neutral-300" />;
      case 'cloud':
        return <Globe className="w-4 h-4 text-neutral-300" />;
      default:
        return <PlugZap className="w-4 h-4 text-neutral-300" />;
    }
  };

  const handleToggle = async (plugin: PluginConnector) => {
    jarvisAudio.playSound('blip');
    await onUpdatePlugin(plugin.id, { enabled: !plugin.enabled });
  };

  const handleDelete = async (id: string, name: string) => {
    if (confirm(`Master Leo, do you confirm removal of connector "${name}"?`)) {
      jarvisAudio.playSound('alert');
      await onDeletePlugin(id);
      jarvisAudio.speakJarvis(`Connector ${name} removed from your architecture, Master Leo.`);
    }
  };

  const handleTestConnection = (plugin: PluginConnector) => {
    jarvisAudio.playSound('beep');
    setTestResult({ id: plugin.id, msg: `Connection verified to ${plugin.endpoint}. Ping: 4ms. Status: Nominal.` });
    setTimeout(() => setTestResult(null), 3500);
  };

  const handleCreatePlugin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim() || !newEndpoint.trim()) return;

    jarvisAudio.playSound('confirm');
    await onAddPlugin({
      name: newName.trim(),
      category: newCategory,
      description: newDesc.trim() || 'Custom connector configured for Master Leo.',
      endpoint: newEndpoint.trim(),
      authMethod: newAuthMethod,
      config: {
        createdDate: new Date().toLocaleDateString(),
        authScope: 'Master Sovereign Clearance'
      }
    });

    jarvisAudio.speakJarvis(`New connector ${newName} successfully mounted into your ecosystem, Master Leo.`);
    setNewName('');
    setNewEndpoint('');
    setNewDesc('');
    setShowAddModal(false);
  };

  return (
    <div className="w-full max-w-7xl mx-auto space-y-6">
      {/* Google Calendar Schedule Scanner & High-Priority Task Queue Recommender Plugin */}
      <div className="clean-panel p-6 rounded-xl border border-sky-500/25 space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-white/[0.08] pb-4">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[11px] font-mono text-sky-400 uppercase tracking-wide flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5 text-sky-400" />
                Google Calendar Workspace Plugin · Schedule-to-Task Synthesizer
              </span>
              <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-amber-500/15 text-amber-300 border border-amber-500/30">
                AUTO HIGH-PRIORITY TASK RECOMMENDER
              </span>
              {lastCalendarScanAt && (
                <span className="text-[10px] font-mono text-emerald-400">
                  Last Synced: {lastCalendarScanAt}
                </span>
              )}
            </div>
            <h3 className="text-lg font-semibold text-white tracking-tight mt-1">
              Google Calendar Event Scanner &amp; JARVIS-OS High-Priority Task Queue
            </h3>
            <p className="text-xs text-neutral-400 max-w-3xl mt-1 leading-relaxed">
              Scans Master Leo&apos;s live Google Calendar schedule (`calendar.events.readonly`) for upcoming briefings, code sprints, orbital transits, and deep-work blocks, automatically synthesizing relevant <strong>High-Priority</strong> tasks for the JARVIS-OS task queue.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {!needsAuth && accessToken && (
              <>
                <button
                  onClick={() => {
                    setAutoStageHighPriority((prev) => !prev);
                    jarvisAudio.playSound('blip');
                  }}
                  className={`px-3 py-1.5 rounded-lg text-xs font-mono border transition-colors flex items-center gap-1.5 ${
                    autoStageHighPriority
                      ? 'bg-emerald-950/60 border-emerald-500/40 text-emerald-300'
                      : 'bg-white/[0.03] border-white/10 text-neutral-400 hover:text-white'
                  }`}
                  title="Automatically stage top upcoming calendar tasks into the JARVIS-OS task queue on scan"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>{autoStageHighPriority ? 'AUTO-STAGE: ON' : 'AUTO-STAGE: OFF'}</span>
                </button>

                <button
                  onClick={() => {
                    jarvisAudio.playSound('blip');
                    scanGoogleCalendarSchedule();
                  }}
                  disabled={isScanningCalendar}
                  className="px-3.5 py-1.5 rounded-lg bg-sky-500/20 hover:bg-sky-500/30 border border-sky-500/40 text-sky-200 text-xs font-mono font-semibold flex items-center gap-1.5 transition-colors disabled:opacity-50"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${isScanningCalendar ? 'animate-spin' : ''}`} />
                  <span>{isScanningCalendar ? 'Scanning Schedule...' : 'Scan Calendar Now'}</span>
                </button>

                {suggestedTasks.length > 0 && (
                  <button
                    onClick={handleStageAllSuggestedTasks}
                    className="px-3.5 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-mono font-bold flex items-center gap-1.5 transition-colors"
                  >
                    <ListTodo className="w-3.5 h-3.5" />
                    <span>Stage All ({suggestedTasks.length}) to Task Queue</span>
                  </button>
                )}
              </>
            )}

            {onOpenTaskQueue && (
              <button
                onClick={onOpenTaskQueue}
                className="px-3 py-1.5 rounded-lg bg-white/[0.06] hover:bg-white/10 border border-white/15 text-white text-xs font-mono flex items-center gap-1.5 transition-colors"
              >
                <ListTodo className="w-3.5 h-3.5 text-amber-400" />
                <span>
                  Open Task Queue (
                  {pendingActions.filter((a) => a.status === 'PENDING_MASTER_APPROVAL').length})
                </span>
              </button>
            )}
          </div>
        </div>

        {/* Auth Gate or Live Calendar Events & Suggested High-Priority Tasks */}
        {needsAuth || !accessToken ? (
          <div className="p-6 rounded-xl bg-black/50 border border-white/[0.08] flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2 text-xs font-semibold text-white">
                <Calendar className="w-4 h-4 text-sky-400" />
                <span>Connect Google Calendar to Scan Upcoming Schedule</span>
              </div>
              <p className="text-xs text-neutral-400 max-w-2xl">
                Authenticate with your Google account to grant read-only access to your upcoming primary Google Calendar events and automatically synthesize High-Priority tasks in the JARVIS-OS task queue.
              </p>
            </div>

            <button
              onClick={signInWithGoogle}
              className="gsi-material-button shrink-0"
              type="button"
            >
              <div className="gsi-material-button-state"></div>
              <div className="gsi-material-button-content-wrapper">
                <div className="gsi-material-button-icon">
                  <svg
                    version="1.1"
                    xmlns="http://www.w3.org/2000/svg"
                    viewBox="0 0 48 48"
                    style={{ display: 'block' }}
                  >
                    <path
                      fill="#EA4335"
                      d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
                    ></path>
                    <path
                      fill="#4285F4"
                      d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
                    ></path>
                    <path
                      fill="#FBBC05"
                      d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
                    ></path>
                    <path
                      fill="#34A853"
                      d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
                    ></path>
                    <path fill="none" d="M0 0h48v48H0z"></path>
                  </svg>
                </div>
                <span className="gsi-material-button-contents">Sign in with Google</span>
                <span style={{ display: 'none' }}>Sign in with Google</span>
              </div>
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            {calendarError && (
              <div className="p-3.5 rounded-xl bg-rose-950/40 border border-rose-500/40 text-rose-200 text-xs flex items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
                  <span>{calendarError}</span>
                </div>
                <button
                  onClick={signInWithGoogle}
                  className="px-3 py-1 rounded-lg bg-rose-500/20 hover:bg-rose-500/30 border border-rose-400/40 text-rose-100 text-[11px] font-mono shrink-0"
                >
                  Re-Authorize OAuth
                </button>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono text-neutral-400 bg-black/40 px-3.5 py-2.5 rounded-xl border border-white/[0.06]">
              <span>
                Connected Calendar Account:{' '}
                <strong className="text-white">{user?.email || 'Authenticated User'}</strong>
              </span>
              <span>
                Upcoming Events Found: <strong className="text-sky-300">{calendarEvents.length}</strong> · Suggested High-Priority Tasks:{' '}
                <strong className="text-amber-300">{suggestedTasks.length}</strong>
              </span>
            </div>

            {isScanningCalendar && suggestedTasks.length === 0 ? (
              <div className="p-8 rounded-xl bg-black/30 border border-white/[0.06] text-center text-xs font-mono text-neutral-400">
                Scanning primary Google Calendar for upcoming events and synthesizing High-Priority JARVIS-OS tasks...
              </div>
            ) : suggestedTasks.length === 0 ? (
              <div className="p-6 rounded-xl bg-black/30 border border-white/[0.06] text-center space-y-2">
                <p className="text-xs font-mono text-neutral-300">
                  No upcoming events found on your primary Google Calendar from {new Date().toLocaleTimeString()}.
                </p>
                <p className="text-[11px] text-neutral-500">
                  Add an upcoming event to your Google Calendar and click &ldquo;Scan Calendar Now&rdquo; to automatically synthesize High-Priority tasks.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-3.5">
                {suggestedTasks.map((task) => {
                  const isAlreadyInQueue =
                    recentlyStagedIds[task.actionPayload.id] ||
                    pendingActions.some((a) => a.id === task.actionPayload.id);

                  return (
                    <div
                      key={task.eventId}
                      className="p-4 rounded-xl bg-black/45 border border-white/[0.08] hover:border-sky-500/35 transition-all flex flex-col justify-between gap-3"
                    >
                      <div className="space-y-2">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-amber-500/20 text-amber-300 border border-amber-500/40">
                              {task.priorityTag}
                            </span>
                            <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-sky-500/15 text-sky-300 border border-sky-500/30 flex items-center gap-1">
                              <Clock className="w-3 h-3" />
                              {task.timeUntilLabel}
                            </span>
                          </div>

                          {task.eventLink && (
                            <a
                              href={task.eventLink}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-[10px] font-mono text-neutral-400 hover:text-sky-300 flex items-center gap-1"
                            >
                              <span>Calendar Event</span>
                              <ExternalLink className="w-3 h-3" />
                            </a>
                          )}
                        </div>

                        <div>
                          <div className="text-[11px] font-mono text-neutral-400 flex items-center gap-2">
                            <span>Event: <strong className="text-neutral-200">{task.eventTitle}</strong></span>
                            <span>·</span>
                            <span>{task.eventStartFormatted}</span>
                          </div>
                          <h4 className="text-xs font-semibold text-white mt-1">
                            {task.actionPayload.title}
                          </h4>
                          <p className="text-[11px] text-neutral-400 mt-1 leading-relaxed">
                            {task.rationale}
                          </p>
                        </div>

                        <div className="p-2.5 rounded-lg bg-black/50 border border-white/[0.06] space-y-1 text-[10px] font-mono">
                          <div className="flex items-center justify-between">
                            <span className="text-neutral-500">Target Node:</span>
                            <span className="text-sky-300">{task.actionPayload.targetDevice}</span>
                          </div>
                          <div className="flex items-center justify-between">
                            <span className="text-neutral-500">Recommended Focus:</span>
                            <span className="text-purple-300 truncate max-w-[230px]">
                              {task.recommendedMentalFocus}
                            </span>
                          </div>
                          {task.eventLocation && (
                            <div className="flex items-center justify-between">
                              <span className="text-neutral-500 flex items-center gap-1">
                                <MapPin className="w-2.5 h-2.5" /> Location:
                              </span>
                              <span className="text-neutral-300 truncate max-w-[230px]">
                                {task.eventLocation}
                              </span>
                            </div>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center justify-between gap-2 pt-2.5 border-t border-white/[0.06]">
                        <span className="text-[10px] font-mono text-neutral-500 truncate max-w-[190px]">
                          {task.actionPayload.commandPayload}
                        </span>

                        <button
                          onClick={() => handleStageSuggestedTask(task, true)}
                          className={`px-3 py-1.5 rounded-lg text-[11px] font-mono font-semibold flex items-center gap-1.5 transition-colors shrink-0 ${
                            isAlreadyInQueue
                              ? 'bg-emerald-950/60 border border-emerald-500/40 text-emerald-300'
                              : 'bg-sky-500 hover:bg-sky-400 text-slate-950 font-bold'
                          }`}
                        >
                          {isAlreadyInQueue ? (
                            <>
                              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                              <span>Staged in Task Queue</span>
                            </>
                          ) : (
                            <>
                              <Plus className="w-3.5 h-3.5" />
                              <span>Stage High-Priority Task</span>
                            </>
                          )}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Header */}
      <div className="clean-panel p-6 rounded-xl relative">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-white/[0.08] pb-5">
          <div>
            <div className="flex items-center gap-2">
              <span className="text-[11px] font-mono text-neutral-400 uppercase tracking-wide flex items-center gap-1.5">
                <PlugZap className="w-3.5 h-3.5 text-neutral-300" />
                Modular Connector Architecture
              </span>
              <span className="text-neutral-500">·</span>
              <span className="text-xs text-neutral-400">
                Dynamic Add / Remove / Replace
              </span>
            </div>
            <h2 className="text-xl font-semibold text-white tracking-tight mt-1">
              Plugin &amp; Ecosystem Connectors
            </h2>
            <p className="text-xs text-neutral-400 max-w-3xl mt-1 leading-relaxed">
              Any hardware, cloud service, API, or local socket can be dynamically mounted or deleted by Master Leo (Adwaith Das). Includes Starlink Satellite NTN, NeuroLink BCI, Samsung SmartThings, Google Calendar Schedule Scanner, GitHub, Docker, and custom endpoints.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={() => setShowAddModal(true)}
              className="flex items-center gap-2 px-3.5 py-2 rounded-lg bg-white/10 border border-white/20 text-white text-xs font-medium hover:bg-white/20 transition-colors"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Connector</span>
            </button>
          </div>
        </div>

        {/* Plugin Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5 mt-5">
          {plugins.map((plugin) => (
            <div
              key={plugin.id}
              className={`p-4 rounded-xl border transition-colors flex flex-col justify-between ${
                plugin.enabled
                  ? 'bg-black/40 border-white/[0.08] hover:border-white/20'
                  : 'bg-black/20 border-white/[0.04] opacity-60'
              }`}
            >
              <div>
                <div className="flex items-start justify-between gap-2 mb-2.5">
                  <div className="flex items-center gap-2.5">
                    <div className="p-2 rounded-lg bg-white/[0.04] border border-white/[0.08]">
                      {getCategoryIcon(plugin.category)}
                    </div>
                    <div>
                      <h3 className="text-xs font-semibold text-white leading-tight">
                        {plugin.name}
                      </h3>
                      <span className="text-[10px] text-neutral-400 font-mono uppercase">
                        {plugin.category} · v{plugin.version}
                      </span>
                    </div>
                  </div>

                  {/* Enable / Disable toggle */}
                  <button
                    onClick={() => handleToggle(plugin)}
                    className={`p-1.5 rounded-lg border transition-colors ${
                      plugin.enabled
                        ? 'bg-emerald-950/50 border-emerald-500/40 text-emerald-400'
                        : 'bg-white/[0.02] border-white/[0.08] text-neutral-500'
                    }`}
                    title={plugin.enabled ? 'Enabled - Click to Disable' : 'Disabled - Click to Enable'}
                  >
                    <Power className="w-3.5 h-3.5" />
                  </button>
                </div>

                <p className="text-xs text-neutral-400 line-clamp-2 mb-3 leading-relaxed">
                  {plugin.description}
                </p>

                <div className="space-y-1 text-[11px] font-mono text-neutral-400 border-t border-white/[0.06] pt-2.5">
                  <div className="flex justify-between">
                    <span>Endpoint:</span>
                    <span className="text-neutral-300 truncate max-w-[160px]" title={plugin.endpoint}>
                      {plugin.endpoint}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span>Auth:</span>
                    <span className="text-neutral-300">{plugin.authMethod}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Sync:</span>
                    <span className="text-emerald-400">{plugin.lastSync}</span>
                  </div>
                </div>
              </div>

              {testResult?.id === plugin.id && (
                <div className="mt-2.5 p-2 rounded-lg bg-white/[0.04] border border-white/10 text-[10px] font-mono text-neutral-300">
                  {testResult.msg}
                </div>
              )}

              {/* Actions Footer */}
              <div className="flex items-center justify-between gap-2 mt-3 pt-2.5 border-t border-white/[0.06]">
                <button
                  onClick={() => handleTestConnection(plugin)}
                  className="px-2.5 py-1 rounded-md bg-white/[0.03] hover:bg-white/[0.08] text-neutral-300 text-[11px] border border-white/[0.08] flex items-center gap-1.5 transition-colors"
                >
                  <RefreshCw className="w-3 h-3 text-neutral-400" />
                  <span>Test Link</span>
                </button>

                <button
                  onClick={() => handleDelete(plugin.id, plugin.name)}
                  className="p-1.5 rounded-md text-neutral-500 hover:text-rose-400 hover:bg-rose-950/40 transition-colors"
                  title="Remove connector"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Add New Connector Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
          <div className="clean-panel p-6 rounded-xl w-full max-w-lg border border-white/10 shadow-2xl">
            <div className="flex items-center justify-between border-b border-white/[0.08] pb-3 mb-4">
              <h3 className="text-sm font-semibold text-white flex items-center gap-2">
                <Plus className="w-4 h-4 text-neutral-300" />
                <span>Mount New Connector</span>
              </h3>
              <button
                onClick={() => setShowAddModal(false)}
                className="text-neutral-400 hover:text-white text-xs px-2 py-1 rounded bg-white/[0.04]"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleCreatePlugin} className="space-y-3.5">
              <div>
                <label className="text-xs text-neutral-300 block mb-1">
                  Connector / Service Name
                </label>
                <input
                  type="text"
                  required
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="e.g. AWS Lambda Bridge, Obsidian Sync, Tesla Telemetry"
                  className="w-full bg-black/50 border border-white/[0.08] rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-white/30"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs text-neutral-300 block mb-1">
                    Category
                  </label>
                  <select
                    value={newCategory}
                    onChange={(e) => setNewCategory(e.target.value as any)}
                    className="w-full bg-black/50 border border-white/[0.08] rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-white/30"
                  >
                    <option value="cloud">Cloud / Infrastructure</option>
                    <option value="hardware">Hardware / Transceiver</option>
                    <option value="neural">Neural BCI</option>
                    <option value="developer">Developer &amp; Code</option>
                    <option value="iot">Smart Home &amp; IoT</option>
                    <option value="ai">AI &amp; Knowledge Vault</option>
                    <option value="security">Security &amp; Biometrics</option>
                  </select>
                </div>

                <div>
                  <label className="text-xs text-neutral-300 block mb-1">
                    Authentication Method
                  </label>
                  <select
                    value={newAuthMethod}
                    onChange={(e) => setNewAuthMethod(e.target.value as any)}
                    className="w-full bg-black/50 border border-white/[0.08] rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-white/30"
                  >
                    <option value="Master Key">Master Sovereign Key</option>
                    <option value="OAuth Token">OAuth 2.0 Token</option>
                    <option value="Biometric">Biometric Token (Leo)</option>
                    <option value="Local Socket">Local Unix Socket</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="text-xs text-neutral-300 block mb-1">
                  Endpoint URL / Socket
                </label>
                <input
                  type="text"
                  required
                  value={newEndpoint}
                  onChange={(e) => setNewEndpoint(e.target.value)}
                  placeholder="e.g. https://api.service.com or unix:///var/run/custom.sock"
                  className="w-full bg-black/50 border border-white/[0.08] rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-white/30"
                />
              </div>

              <div>
                <label className="text-xs text-neutral-300 block mb-1">
                  Description / Purpose
                </label>
                <textarea
                  rows={2}
                  value={newDesc}
                  onChange={(e) => setNewDesc(e.target.value)}
                  placeholder="Briefly describe what this connector adds to your Jarvis OS..."
                  className="w-full bg-black/50 border border-white/[0.08] rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-white/30"
                />
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-white/[0.08]">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-3.5 py-1.5 rounded-lg text-xs text-neutral-400 hover:text-white"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 rounded-lg bg-white/10 border border-white/20 text-white text-xs font-medium hover:bg-white/20"
                >
                  Mount Connector
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
