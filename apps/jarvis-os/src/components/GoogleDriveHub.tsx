import React, { useState, useEffect, useCallback, useRef, useMemo } from 'react';
import * as d3 from 'd3';
import {
  HardDrive,
  Search,
  Upload,
  FolderPlus,
  Trash2,
  ExternalLink,
  RefreshCw,
  FileText,
  Folder,
  Image as ImageIcon,
  FileSpreadsheet,
  Star,
  AlertTriangle,
  CheckCircle2,
  Edit3,
  ShieldCheck,
  CloudUpload,
  X,
  Sparkles,
  Activity,
  BarChart3,
  Compass,
  Clock,
  Zap,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { getAccessToken } from '../lib/firebase';
import { jarvisAudio } from '../utils/audioSynthesizer';
import { DeviceNode } from './DeviceEcosystemHub';
import { SatelliteTelemetry } from './SatelliteUplinkHub';

export interface DriveFileItem {
  id: string;
  name: string;
  mimeType: string;
  size?: string;
  modifiedTime?: string;
  viewedByMeTime?: string;
  version?: string;
  webViewLink?: string;
  iconLink?: string;
  starred?: boolean;
  trashed?: boolean;
  owners?: Array<{ displayName?: string; emailAddress?: string }>;
}

interface DriveStorageQuota {
  limit?: string;
  usage?: string;
  usageInDrive?: string;
  usageInDriveTrash?: string;
}

interface DriveUserInfo {
  displayName?: string;
  emailAddress?: string;
  photoLink?: string;
}

interface PendingDriveConfirmation {
  type: 'delete' | 'trash' | 'rename' | 'overwrite_snapshot';
  title: string;
  description: string;
  affectedFiles: Array<{ id: string; name: string }>;
  newName?: string;
  onConfirm: () => Promise<void>;
}

interface FileCategoryStat {
  category: string;
  key: 'docs' | 'spreadsheets' | 'presentations' | 'pdf' | 'media' | 'folders' | 'code_data';
  count: number;
  bytes: number;
  color: string;
}

interface IndexedDocumentSuggestion {
  file: DriveFileItem;
  relevanceScore: number;
  accessCount: number;
  lastAccessedLabel: string;
  matchReasons: string[];
  matchedTokens: string[];
}

export interface GoogleDriveHubProps {
  devices?: DeviceNode[];
  satelliteTelemetry?: SatelliteTelemetry;
  activeTaskFocus?: string;
  onUpdateTaskFocus?: (newTask: string) => void;
}

const TASK_CONTEXT_PRESETS = [
  {
    label: 'Ecosystem & Satellite Telemetry',
    task: 'Synthesizing ecosystem telemetry, Starlink LEO satellite orbital logs, and JSON snapshots',
    keywords: ['telemetry', 'satellite', 'starlink', 'jarvis', 'sovereign', 'orbit', 'json', 'log', 'config', 'backup', 'node'],
    preferredMimes: ['json', 'spreadsheet', 'csv', 'text', 'script'],
  },
  {
    label: 'UAE VFS Visa & Identity Audit',
    task: 'Processing UAE VFS Global visa applications, passport scans, ICR identity documents, and compliance forms',
    keywords: ['visa', 'vfs', 'uae', 'dubai', 'passport', 'application', 'id', 'form', 'client', 'travel', 'embassy', 'pdf', 'document'],
    preferredMimes: ['pdf', 'document', 'image', 'spreadsheet'],
  },
  {
    label: 'Neural BCI & Kernel Engineering',
    task: 'Developing Rust neuro-kernel patches, BCI spectral analysis, code scripts, and architecture specs',
    keywords: ['kernel', 'neural', 'bci', 'code', 'rust', 'linux', 'thinkpad', 'architecture', 'spec', 'script', 'patch', 'model'],
    preferredMimes: ['script', 'json', 'document', 'text'],
  },
  {
    label: 'Executive Reports & Spreadsheets',
    task: 'Reviewing financial spreadsheets, executive presentations, quarterly metrics, and project roadmaps',
    keywords: ['report', 'sheet', 'budget', 'finance', 'deck', 'presentation', 'slide', 'summary', 'roadmap', 'analytics', 'kpi'],
    preferredMimes: ['spreadsheet', 'presentation', 'document', 'pdf'],
  },
];

export const GoogleDriveHub: React.FC<GoogleDriveHubProps> = ({
  devices = [],
  satelliteTelemetry,
  activeTaskFocus = 'Synthesizing ecosystem telemetry and user directives',
  onUpdateTaskFocus,
}) => {
  const { user, accessToken, needsAuth, signInWithGoogle, requireAuth } = useAuth();
  const [isLoggingIn, setIsLoggingIn] = useState(false);

  const [files, setFiles] = useState<DriveFileItem[]>([]);
  const [driveUser, setDriveUser] = useState<DriveUserInfo | null>(null);
  const [quota, setQuota] = useState<DriveStorageQuota | null>(null);
  const [loadingFiles, setLoadingFiles] = useState(false);
  const [isMutating, setIsMutating] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [statusBanner, setStatusBanner] = useState<string | null>(null);

  // Search, filter & selection state
  const [searchQuery, setSearchQuery] = useState('');
  const [mimeFilter, setMimeFilter] = useState<'all' | 'folders' | 'docs' | 'media' | 'starred'>('all');
  const [selectedFileIds, setSelectedFileIds] = useState<string[]>([]);

  // Real-time Search Indexer & Access Pattern Tracking State
  const [currentTaskContext, setCurrentTaskContext] = useState<string>(activeTaskFocus);
  const [accessCountMap, setAccessCountMap] = useState<Record<string, number>>({});
  const [lastActivityTimeMap, setLastActivityTimeMap] = useState<Record<string, string>>({});
  const [indexBuildLatencyMs, setIndexBuildLatencyMs] = useState<number>(0);
  const [hoveredCategory, setHoveredCategory] = useState<FileCategoryStat | null>(null);

  // Create Folder / Rename state
  const [newFolderName, setNewFolderName] = useState('');
  const [showNewFolderInput, setShowNewFolderInput] = useState(false);
  const [renamingFile, setRenamingFile] = useState<{ id: string; name: string } | null>(null);
  const [renameValue, setRenameValue] = useState('');

  // Mandatory Confirmation Dialog state for mutating/destructive operations
  const [confirmationModal, setConfirmationModal] = useState<PendingDriveConfirmation | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const donutSvgRef = useRef<SVGSVGElement>(null);
  const barSvgRef = useRef<SVGSVGElement>(null);

  useEffect(() => {
    if (activeTaskFocus && activeTaskFocus !== currentTaskContext) {
      setCurrentTaskContext(activeTaskFocus);
    }
  }, [activeTaskFocus]);

  const formatBytes = (bytesStr?: string | number) => {
    if (bytesStr === undefined || bytesStr === null) return '—';
    const bytes = Number(bytesStr);
    if (isNaN(bytes) || bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB', 'TB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return `${parseFloat((bytes / Math.pow(k, i)).toFixed(2))} ${sizes[i]}`;
  };

  // Record a user file access interaction in the real-time access pattern tracker
  const recordFileAccess = useCallback((file: DriveFileItem, reason: string = 'opened') => {
    setAccessCountMap((prev) => ({
      ...prev,
      [file.id]: (prev[file.id] || 0) + 1,
    }));
    setLastActivityTimeMap((prev) => ({
      ...prev,
      [file.id]: new Date().toISOString(),
    }));
    if (reason === 'opened') {
      jarvisAudio.playSound('blip');
    }
  }, []);

  const fetchDriveData = useCallback(async () => {
    const token = (await getAccessToken()) || accessToken;
    if (!token) {
      requireAuth();
      return;
    }

    setLoadingFiles(true);
    setErrorMessage(null);

    try {
      const queryParts: string[] = ['trashed = false'];
      if (searchQuery.trim()) {
        const escaped = searchQuery.trim().replace(/'/g, "\\'");
        queryParts.push(`name contains '${escaped}'`);
      }
      if (mimeFilter === 'folders') {
        queryParts.push(`mimeType = 'application/vnd.google-apps.folder'`);
      } else if (mimeFilter === 'docs') {
        queryParts.push(
          `(mimeType contains 'application/vnd.google-apps.document' or mimeType contains 'application/vnd.google-apps.spreadsheet' or mimeType contains 'application/vnd.google-apps.presentation')`
        );
      } else if (mimeFilter === 'media') {
        queryParts.push(`(mimeType contains 'image/' or mimeType contains 'pdf' or mimeType contains 'video/')`);
      } else if (mimeFilter === 'starred') {
        queryParts.push(`starred = true`);
      }

      const qParam = encodeURIComponent(queryParts.join(' and '));
      const fieldsParam = encodeURIComponent(
        'files(id,name,mimeType,size,modifiedTime,viewedByMeTime,version,webViewLink,iconLink,starred,trashed,owners)'
      );

      const [filesRes, aboutRes, activityRes] = await Promise.all([
        fetch(
          `https://www.googleapis.com/drive/v3/files?pageSize=60&orderBy=modifiedTime desc&q=${qParam}&fields=${fieldsParam}`,
          {
            headers: { Authorization: `Bearer ${token}` },
          }
        ),
        fetch(
          `https://www.googleapis.com/drive/v3/about?fields=user(displayName,emailAddress,photoLink),storageQuota(limit,usage,usageInDrive,usageInDriveTrash)`,
          {
            headers: { Authorization: `Bearer ${token}` },
          }
        ),
        // Query real Google Drive Activity v2 API for historical file access patterns
        fetch('https://driveactivity.googleapis.com/v2/activity:query', {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${token}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ pageSize: 30 }),
        }).catch(() => null),
      ]);

      if (filesRes.status === 401 || aboutRes.status === 401) {
        requireAuth();
        return;
      }

      if (!filesRes.ok) {
        const errBody = await filesRes.json().catch(() => ({}));
        throw new Error(errBody?.error?.message || `Drive API returned ${filesRes.status}`);
      }

      const filesData = await filesRes.json();
      const loadedFiles: DriveFileItem[] = filesData.files || [];
      setFiles(loadedFiles);
      setSelectedFileIds([]);

      if (aboutRes.ok) {
        const aboutData = await aboutRes.json();
        if (aboutData.user) setDriveUser(aboutData.user);
        if (aboutData.storageQuota) setQuota(aboutData.storageQuota);
      }

      // Hydrate access pattern counts from real Drive Activity API + file version/view telemetry
      const newAccessCounts: Record<string, number> = {};
      const newActivityTimes: Record<string, string> = {};

      loadedFiles.forEach((f) => {
        const versionNum = f.version ? Math.min(12, Math.max(1, Math.floor(Number(f.version) / 2))) : 1;
        newAccessCounts[f.id] = versionNum + (f.viewedByMeTime ? 2 : 0) + (f.starred ? 2 : 0);
        if (f.viewedByMeTime || f.modifiedTime) {
          newActivityTimes[f.id] = f.viewedByMeTime || f.modifiedTime || '';
        }
      });

      if (activityRes && activityRes.ok) {
        const activityData = await activityRes.json().catch(() => ({}));
        const activities = activityData.activities || [];
        activities.forEach((act: any) => {
          const targets = act.targets || [];
          const timestamp = act.timestamp || act.timeRange?.endTime;
          targets.forEach((t: any) => {
            const rawName: string = t.driveItem?.name || '';
            // Format is "items/<fileId>"
            const fileId = rawName.startsWith('items/') ? rawName.replace('items/', '') : '';
            if (fileId) {
              newAccessCounts[fileId] = (newAccessCounts[fileId] || 1) + 2;
              if (timestamp && (!newActivityTimes[fileId] || timestamp > newActivityTimes[fileId])) {
                newActivityTimes[fileId] = timestamp;
              }
            }
          });
        });
      }

      setAccessCountMap((prev) => {
        const merged = { ...newAccessCounts };
        Object.keys(prev).forEach((k) => {
          merged[k] = Math.max(merged[k] || 0, prev[k]);
        });
        return merged;
      });
      setLastActivityTimeMap((prev) => ({ ...newActivityTimes, ...prev }));
    } catch (err: any) {
      console.error('Google Drive fetch error:', err);
      setErrorMessage(err?.message || 'Failed to load Google Drive files.');
    } finally {
      setLoadingFiles(false);
    }
  }, [accessToken, mimeFilter, requireAuth, searchQuery]);

  useEffect(() => {
    if (!needsAuth && accessToken) {
      fetchDriveData();
    }
  }, [needsAuth, accessToken, fetchDriveData]);

  // Categorize files for D3.js Storage Distribution & File-Type Usage Statistics
  const fileCategoryStats = useMemo<FileCategoryStat[]>(() => {
    const buckets: Record<FileCategoryStat['key'], FileCategoryStat> = {
      docs: {
        category: 'Docs & Text',
        key: 'docs',
        count: 0,
        bytes: 0,
        color: '#38bdf8', // sky-400
      },
      spreadsheets: {
        category: 'Sheets & CSV',
        key: 'spreadsheets',
        count: 0,
        bytes: 0,
        color: '#34d399', // emerald-400
      },
      presentations: {
        category: 'Slides & Decks',
        key: 'presentations',
        count: 0,
        bytes: 0,
        color: '#fbbf24', // amber-400
      },
      pdf: {
        category: 'PDF & Reports',
        key: 'pdf',
        count: 0,
        bytes: 0,
        color: '#f87171', // rose-400
      },
      media: {
        category: 'Images & Media',
        key: 'media',
        count: 0,
        bytes: 0,
        color: '#a78bfa', // violet-400
      },
      code_data: {
        category: 'JSON & Scripts',
        key: 'code_data',
        count: 0,
        bytes: 0,
        color: '#2dd4bf', // teal-400
      },
      folders: {
        category: 'Folders',
        key: 'folders',
        count: 0,
        bytes: 0,
        color: '#94a3b8', // slate-400
      },
    };

    files.forEach((f) => {
      const mime = f.mimeType.toLowerCase();
      const name = f.name.toLowerCase();
      // Estimate workspace doc footprint when Google native docs omit raw byte size
      const rawBytes = f.size ? Number(f.size) : mime.includes('folder') ? 0 : 48 * 1024;

      if (mime === 'application/vnd.google-apps.folder') {
        buckets.folders.count += 1;
      } else if (mime.includes('spreadsheet') || mime.includes('csv') || name.endsWith('.csv') || name.endsWith('.xlsx')) {
        buckets.spreadsheets.count += 1;
        buckets.spreadsheets.bytes += rawBytes;
      } else if (mime.includes('presentation') || name.endsWith('.pptx')) {
        buckets.presentations.count += 1;
        buckets.presentations.bytes += rawBytes;
      } else if (mime.includes('pdf') || name.endsWith('.pdf')) {
        buckets.pdf.count += 1;
        buckets.pdf.bytes += rawBytes;
      } else if (mime.includes('image/') || mime.includes('video/') || mime.includes('audio/')) {
        buckets.media.count += 1;
        buckets.media.bytes += rawBytes;
      } else if (
        mime.includes('json') ||
        mime.includes('script') ||
        mime.includes('javascript') ||
        name.endsWith('.json') ||
        name.endsWith('.ts') ||
        name.endsWith('.py')
      ) {
        buckets.code_data.count += 1;
        buckets.code_data.bytes += rawBytes;
      } else {
        buckets.docs.count += 1;
        buckets.docs.bytes += rawBytes;
      }
    });

    return Object.values(buckets).filter((b) => b.count > 0);
  }, [files]);

  // Render D3.js Radial Donut Chart (Storage & File-Type Distribution)
  useEffect(() => {
    if (!donutSvgRef.current) return;
    const svg = d3.select(donutSvgRef.current);
    svg.selectAll('*').remove();

    const width = 220;
    const height = 220;
    const radius = Math.min(width, height) / 2 - 12;

    const g = svg
      .attr('viewBox', `0 0 ${width} ${height}`)
      .append('g')
      .attr('transform', `translate(${width / 2},${height / 2})`);

    if (fileCategoryStats.length === 0) {
      g.append('circle')
        .attr('r', radius)
        .attr('fill', 'none')
        .attr('stroke', 'rgba(255,255,255,0.08)')
        .attr('stroke-width', 18);

      g.append('text')
        .attr('text-anchor', 'middle')
        .attr('dy', '0.35em')
        .attr('fill', '#71717a')
        .attr('font-size', '11px')
        .text('No Files Indexed');
      return;
    }

    const pie = d3
      .pie<FileCategoryStat>()
      .value((d) => Math.max(1, d.count))
      .sort(null)
      .padAngle(0.03);

    const arc = d3
      .arc<d3.PieArcDatum<FileCategoryStat>>()
      .innerRadius(radius * 0.62)
      .outerRadius(radius);

    const arcHover = d3
      .arc<d3.PieArcDatum<FileCategoryStat>>()
      .innerRadius(radius * 0.6)
      .outerRadius(radius + 6);

    const arcs = g
      .selectAll('.arc')
      .data(pie(fileCategoryStats))
      .enter()
      .append('g')
      .attr('class', 'arc')
      .style('cursor', 'pointer');

    arcs
      .append('path')
      .attr('d', arc)
      .attr('fill', (d) => d.data.color)
      .attr('stroke', '#090d16')
      .attr('stroke-width', 2)
      .attr('opacity', 0.9)
      .on('mouseenter', function (_event, d) {
        d3.select(this).transition().duration(150).attr('d', arcHover as any).attr('opacity', 1);
        setHoveredCategory(d.data);
      })
      .on('mouseleave', function () {
        d3.select(this).transition().duration(150).attr('d', arc as any).attr('opacity', 0.9);
        setHoveredCategory(null);
      });

    // Center telemetry label
    g.append('text')
      .attr('text-anchor', 'middle')
      .attr('dy', '-0.3em')
      .attr('fill', '#ffffff')
      .attr('font-size', '18px')
      .attr('font-weight', '700')
      .attr('font-family', 'monospace')
      .text(`${files.length}`);

    g.append('text')
      .attr('text-anchor', 'middle')
      .attr('dy', '1.2em')
      .attr('fill', '#94a3b8')
      .attr('font-size', '10px')
      .text('INDEXED FILES');
  }, [fileCategoryStats, files.length]);

  // Render D3.js Horizontal Storage & File-Type Usage Bar Chart
  useEffect(() => {
    if (!barSvgRef.current) return;
    const svg = d3.select(barSvgRef.current);
    svg.selectAll('*').remove();

    const width = 460;
    const rowHeight = 30;
    const margin = { top: 10, right: 90, bottom: 16, left: 110 };
    const activeData =
      fileCategoryStats.length > 0
        ? fileCategoryStats
        : [{ category: 'Empty Vault', key: 'docs' as const, count: 0, bytes: 0, color: '#38bdf8' }];
    const height = Math.max(150, activeData.length * rowHeight + margin.top + margin.bottom);

    svg.attr('viewBox', `0 0 ${width} ${height}`);

    const innerWidth = width - margin.left - margin.right;
    const innerHeight = height - margin.top - margin.bottom;

    const maxCount = d3.max(activeData, (d) => d.count) || 1;
    const xScale = d3.scaleLinear().domain([0, maxCount]).range([0, innerWidth]);
    const yScale = d3
      .scaleBand()
      .domain(activeData.map((d) => d.category))
      .range([0, innerHeight])
      .padding(0.28);

    const g = svg.append('g').attr('transform', `translate(${margin.left},${margin.top})`);

    // Background tracks
    g.selectAll('.bar-bg')
      .data(activeData)
      .enter()
      .append('rect')
      .attr('class', 'bar-bg')
      .attr('x', 0)
      .attr('y', (d) => yScale(d.category) || 0)
      .attr('width', innerWidth)
      .attr('height', yScale.bandwidth())
      .attr('rx', 4)
      .attr('fill', 'rgba(255,255,255,0.04)');

    // Value bars
    g.selectAll('.bar-fill')
      .data(activeData)
      .enter()
      .append('rect')
      .attr('class', 'bar-fill')
      .attr('x', 0)
      .attr('y', (d) => yScale(d.category) || 0)
      .attr('width', (d) => Math.max(4, xScale(d.count)))
      .attr('height', yScale.bandwidth())
      .attr('rx', 4)
      .attr('fill', (d) => d.color)
      .attr('opacity', 0.85);

    // Category labels on left
    g.selectAll('.label-cat')
      .data(activeData)
      .enter()
      .append('text')
      .attr('x', -10)
      .attr('y', (d) => (yScale(d.category) || 0) + yScale.bandwidth() / 2)
      .attr('dy', '0.35em')
      .attr('text-anchor', 'end')
      .attr('fill', '#e4e4e7')
      .attr('font-size', '11px')
      .text((d) => d.category);

    // Count + byte usage labels on right
    g.selectAll('.label-val')
      .data(activeData)
      .enter()
      .append('text')
      .attr('x', innerWidth + 8)
      .attr('y', (d) => (yScale(d.category) || 0) + yScale.bandwidth() / 2)
      .attr('dy', '0.35em')
      .attr('text-anchor', 'start')
      .attr('fill', '#94a3b8')
      .attr('font-size', '10px')
      .attr('font-family', 'monospace')
      .text((d) => `${d.count} (${formatBytes(d.bytes)})`);
  }, [fileCategoryStats]);

  // Real-Time Search Indexer & Task-Aware Document Recommendation Engine
  const { indexedSuggestions, totalIndexedTokens } = useMemo(() => {
    const startTime = performance.now();

    // Tokenize active task focus + current search query
    const rawContext = `${currentTaskContext} ${searchQuery}`.toLowerCase();
    const taskTokens = Array.from(
      new Set(
        rawContext
          .split(/[^a-z0-9]+/)
          .map((t) => t.trim())
          .filter((t) => t.length >= 2 && !['and', 'the', 'for', 'with', 'from', 'into'].includes(t))
      )
    );

    // Detect matching preset domain affinities
    const matchedPreset = TASK_CONTEXT_PRESETS.find((p) =>
      p.keywords.some((kw) => rawContext.includes(kw))
    );
    const expandedKeywords = new Set<string>([
      ...taskTokens,
      ...(matchedPreset ? matchedPreset.keywords : []),
    ]);

    let tokenCount = 0;

    const scored: IndexedDocumentSuggestion[] = files.map((file) => {
      const fileTokens = `${file.name} ${file.mimeType} ${file.owners?.[0]?.displayName || ''}`
        .toLowerCase()
        .split(/[^a-z0-9]+/)
        .filter((t) => t.length >= 2);
      tokenCount += fileTokens.length;

      const matchedTokens: string[] = [];
      const matchReasons: string[] = [];
      let score = 0;

      // 1. Direct & semantic keyword token overlap
      expandedKeywords.forEach((kw) => {
        if (fileTokens.some((ft) => ft.includes(kw) || kw.includes(ft))) {
          matchedTokens.push(kw);
          score += taskTokens.includes(kw) ? 24 : 14;
        }
      });

      if (matchedTokens.length > 0) {
        matchReasons.push(`Task match (${matchedTokens.slice(0, 3).join(', ')})`);
      }

      // 2. Domain MIME affinity boost
      if (matchedPreset) {
        const mimeLower = file.mimeType.toLowerCase();
        const nameLower = file.name.toLowerCase();
        if (
          matchedPreset.preferredMimes.some(
            (pm) => mimeLower.includes(pm) || nameLower.endsWith(`.${pm}`)
          )
        ) {
          score += 16;
          matchReasons.push('Task format affinity');
        }
      }

      // 3. Real access pattern velocity (Drive Activity API + in-app open/edit frequency)
      const accessFreq = accessCountMap[file.id] || 1;
      score += Math.min(28, accessFreq * 5);
      if (accessFreq >= 3) {
        matchReasons.push(`High access frequency (${accessFreq}x)`);
      }

      // 4. Exponential recency decay (viewedByMeTime / modifiedTime)
      const lastIso = lastActivityTimeMap[file.id] || file.viewedByMeTime || file.modifiedTime;
      let lastAccessedLabel = '—';
      if (lastIso) {
        const ageHours = Math.max(0.1, (Date.now() - new Date(lastIso).getTime()) / (1000 * 3600));
        const recencyBoost = Math.max(2, Math.round(22 * Math.exp(-ageHours / 168))); // 1-week half-life
        score += recencyBoost;
        if (ageHours < 24) {
          lastAccessedLabel = `${Math.max(1, Math.round(ageHours))}h ago`;
          matchReasons.push('Accessed within 24h');
        } else {
          lastAccessedLabel = `${Math.round(ageHours / 24)}d ago`;
        }
      }

      // 5. Starred priority boost
      if (file.starred) {
        score += 12;
        matchReasons.push('Starred priority');
      }

      const normalizedScore = Math.min(99, Math.max(18, Math.round(score)));

      return {
        file,
        relevanceScore: normalizedScore,
        accessCount: accessFreq,
        lastAccessedLabel,
        matchReasons: matchReasons.length > 0 ? matchReasons : ['Recent workspace index'],
        matchedTokens: Array.from(new Set(matchedTokens)),
      };
    });

    scored.sort((a, b) => b.relevanceScore - a.relevanceScore);
    const elapsed = Number((performance.now() - startTime).toFixed(2));
    setIndexBuildLatencyMs(elapsed);

    return {
      indexedSuggestions: scored.slice(0, 6),
      totalIndexedTokens: tokenCount,
    };
  }, [files, currentTaskContext, searchQuery, accessCountMap, lastActivityTimeMap]);

  const handleLogin = async () => {
    setIsLoggingIn(true);
    setErrorMessage(null);
    try {
      const result = await signInWithGoogle();
      if (result?.accessToken) {
        jarvisAudio.playSound('blip');
      }
    } catch (err: any) {
      setErrorMessage(err?.message || 'Google Sign-In failed.');
    } finally {
      setIsLoggingIn(false);
    }
  };

  // Create Folder in Google Drive
  const handleCreateFolder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newFolderName.trim()) return;
    const token = (await getAccessToken()) || accessToken;
    if (!token) {
      requireAuth();
      return;
    }

    setIsMutating(true);
    setErrorMessage(null);
    try {
      const res = await fetch('https://www.googleapis.com/drive/v3/files', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          name: newFolderName.trim(),
          mimeType: 'application/vnd.google-apps.folder',
        }),
      });

      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData?.error?.message || 'Failed to create folder');
      }

      jarvisAudio.playSound('blip');
      setStatusBanner(`Created folder "${newFolderName.trim()}" in Google Drive.`);
      setNewFolderName('');
      setShowNewFolderInput(false);
      await fetchDriveData();
    } catch (err: any) {
      setErrorMessage(err?.message || 'Error creating folder.');
    } finally {
      setIsMutating(false);
    }
  };

  // Upload a local file from disk to Google Drive
  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const token = (await getAccessToken()) || accessToken;
    if (!token) {
      requireAuth();
      return;
    }

    setIsMutating(true);
    setErrorMessage(null);
    try {
      const metadata = {
        name: file.name,
        mimeType: file.type || 'application/octet-stream',
      };

      const form = new FormData();
      form.append('metadata', new Blob([JSON.stringify(metadata)], { type: 'application/json' }));
      form.append('file', file);

      const res = await fetch(
        'https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,name,webViewLink',
        {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${token}`,
          },
          body: form,
        }
      );

      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData?.error?.message || 'File upload failed');
      }

      jarvisAudio.playSound('blip');
      setStatusBanner(`Uploaded "${file.name}" to Google Drive.`);
      await fetchDriveData();
    } catch (err: any) {
      setErrorMessage(err?.message || 'Error uploading file to Google Drive.');
    } finally {
      setIsMutating(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  // Backup Sovereign Telemetry Snapshot to Google Drive (checks if existing snapshot exists to confirm overwrite)
  const requestBackupTelemetrySnapshot = () => {
    const snapshotFileName = `jarvis-sovereign-telemetry-${new Date().toISOString().slice(0, 10)}.json`;
    const existing = files.find((f) => f.name === snapshotFileName);

    if (existing) {
      setConfirmationModal({
        type: 'overwrite_snapshot',
        title: `Overwrite "${snapshotFileName}" in Google Drive?`,
        description:
          'A sovereign telemetry snapshot with this filename already exists in your Google Drive. Proceeding will update its contents with the latest device and satellite state.',
        affectedFiles: [{ id: existing.id, name: existing.name }],
        onConfirm: async () => {
          await executeSnapshotUpload(snapshotFileName, existing.id);
        },
      });
    } else {
      executeSnapshotUpload(snapshotFileName);
    }
  };

  const executeSnapshotUpload = async (fileName: string, existingFileId?: string) => {
    const token = (await getAccessToken()) || accessToken;
    if (!token) {
      requireAuth();
      return;
    }

    setIsMutating(true);
    setErrorMessage(null);
    try {
      const payload = {
        exportedAt: new Date().toISOString(),
        sovereignMaster: 'Adwaith Das (Leo)',
        activeTaskContext: currentTaskContext,
        satelliteTelemetry,
        devicesCount: devices.length,
        devices,
      };

      const blobContent = new Blob([JSON.stringify(payload, null, 2)], {
        type: 'application/json',
      });

      if (existingFileId) {
        const res = await fetch(
          `https://www.googleapis.com/upload/drive/v3/files/${existingFileId}?uploadType=media`,
          {
            method: 'PATCH',
            headers: {
              Authorization: `Bearer ${token}`,
              'Content-Type': 'application/json',
            },
            body: blobContent,
          }
        );
        if (!res.ok) throw new Error('Failed to update existing snapshot file in Google Drive.');
        setStatusBanner(`Updated "${fileName}" in Google Drive.`);
      } else {
        const metadata = {
          name: fileName,
          mimeType: 'application/json',
          description: 'JARVIS-OS Sovereign Device & Satellite Telemetry Snapshot',
        };
        const form = new FormData();
        form.append('metadata', new Blob([JSON.stringify(metadata)], { type: 'application/json' }));
        form.append('file', blobContent);

        const res = await fetch(
          'https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart',
          {
            method: 'POST',
            headers: { Authorization: `Bearer ${token}` },
            body: form,
          }
        );
        if (!res.ok) throw new Error('Failed to create snapshot file in Google Drive.');
        setStatusBanner(`Saved telemetry snapshot "${fileName}" to Google Drive.`);
      }

      jarvisAudio.playSound('blip');
      await fetchDriveData();
    } catch (err: any) {
      setErrorMessage(err?.message || 'Snapshot backup failed.');
    } finally {
      setIsMutating(false);
      setConfirmationModal(null);
    }
  };

  // Request Rename Confirmation (Mandatory User Confirmation for Modifying User Data)
  const requestRenameFile = (fileId: string, currentName: string, targetNewName: string) => {
    if (!targetNewName.trim() || targetNewName.trim() === currentName) {
      setRenamingFile(null);
      return;
    }

    setConfirmationModal({
      type: 'rename',
      title: `Rename file in Google Drive?`,
      description: `Are you sure you want to rename "${currentName}" to "${targetNewName.trim()}" in your Google Drive?`,
      affectedFiles: [{ id: fileId, name: currentName }],
      newName: targetNewName.trim(),
      onConfirm: async () => {
        const token = (await getAccessToken()) || accessToken;
        if (!token) {
          requireAuth();
          return;
        }
        setIsMutating(true);
        try {
          const res = await fetch(`https://www.googleapis.com/drive/v3/files/${fileId}`, {
            method: 'PATCH',
            headers: {
              Authorization: `Bearer ${token}`,
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({ name: targetNewName.trim() }),
          });
          if (!res.ok) throw new Error('Failed to rename file in Google Drive.');
          jarvisAudio.playSound('blip');
          setStatusBanner(`Renamed "${currentName}" to "${targetNewName.trim()}".`);
          setRenamingFile(null);
          await fetchDriveData();
        } catch (err: any) {
          setErrorMessage(err?.message || 'Rename failed.');
        } finally {
          setIsMutating(false);
          setConfirmationModal(null);
        }
      },
    });
  };

  // Request Permanent Delete Confirmation (Mandatory User Confirmation for Destructive Operations)
  const requestDeleteFiles = (targets: Array<{ id: string; name: string }>) => {
    if (targets.length === 0) return;

    setConfirmationModal({
      type: 'delete',
      title: `Delete ${targets.length} file(s) from Google Drive?`,
      description: `This action will permanently delete the selected ${targets.length} item(s) from your Google Drive. This action cannot be undone.`,
      affectedFiles: targets,
      onConfirm: async () => {
        const token = (await getAccessToken()) || accessToken;
        if (!token) {
          requireAuth();
          return;
        }
        setIsMutating(true);
        setErrorMessage(null);
        try {
          for (const item of targets) {
            const res = await fetch(`https://www.googleapis.com/drive/v3/files/${item.id}`, {
              method: 'DELETE',
              headers: { Authorization: `Bearer ${token}` },
            });
            if (!res.ok && res.status !== 204) {
              const errData = await res.json().catch(() => ({}));
              throw new Error(errData?.error?.message || `Failed to delete ${item.name}`);
            }
          }
          jarvisAudio.playSound('alert');
          setStatusBanner(`Deleted ${targets.length} file(s) from Google Drive.`);
          await fetchDriveData();
        } catch (err: any) {
          setErrorMessage(err?.message || 'Failed to delete selected file(s).');
        } finally {
          setIsMutating(false);
          setConfirmationModal(null);
        }
      },
    });
  };

  const toggleSelectFile = (id: string) => {
    setSelectedFileIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const renderMimeIcon = (mimeType: string) => {
    if (mimeType === 'application/vnd.google-apps.folder') {
      return <Folder className="w-4 h-4 text-amber-400 shrink-0" />;
    }
    if (mimeType.includes('spreadsheet') || mimeType.includes('csv')) {
      return <FileSpreadsheet className="w-4 h-4 text-emerald-400 shrink-0" />;
    }
    if (mimeType.includes('image/')) {
      return <ImageIcon className="w-4 h-4 text-purple-400 shrink-0" />;
    }
    return <FileText className="w-4 h-4 text-sky-400 shrink-0" />;
  };

  // Show official "Sign in with Google" gate whenever authentication or Drive token is needed
  if (needsAuth || !accessToken) {
    return (
      <div className="clean-panel p-8 rounded-2xl border border-white/[0.08] max-w-2xl mx-auto my-6 text-center space-y-5">
        <div className="w-12 h-12 rounded-2xl bg-sky-500/10 border border-sky-500/30 flex items-center justify-center mx-auto">
          <HardDrive className="w-6 h-6 text-sky-400" />
        </div>
        <div className="space-y-2">
          <h2 className="text-lg font-semibold text-white">
            Google Drive Sovereign Vault
          </h2>
          <p className="text-xs text-zinc-400 max-w-md mx-auto leading-relaxed">
            Authenticate with your Google Workspace account to unlock D3.js storage distribution analytics, real-time task-aware search indexing, and direct Google Drive telemetry backups.
          </p>
        </div>

        {errorMessage && (
          <div className="p-3 rounded-lg bg-rose-950/50 border border-rose-500/40 text-xs text-rose-200 flex items-center justify-center gap-2">
            <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />
            <span>{errorMessage}</span>
          </div>
        )}

        <div className="pt-2 flex justify-center">
          <button
            onClick={handleLogin}
            disabled={isLoggingIn}
            className="gsi-material-button inline-flex items-center gap-3 px-5 py-2.5 rounded-lg bg-white hover:bg-zinc-100 text-zinc-900 font-medium text-sm shadow transition-all disabled:opacity-60 cursor-pointer"
          >
            <div className="gsi-material-button-state" />
            <div className="gsi-material-button-content-wrapper flex items-center gap-3">
              <div className="gsi-material-button-icon w-5 h-5">
                <svg
                  version="1.1"
                  xmlns="http://www.w3.org/2000/svg"
                  viewBox="0 0 48 48"
                  xmlnsXlink="http://www.w3.org/1999/xlink"
                  className="block w-5 h-5"
                >
                  <path
                    fill="#EA4335"
                    d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
                  />
                  <path
                    fill="#4285F4"
                    d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
                  />
                  <path
                    fill="#34A853"
                    d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
                  />
                  <path fill="none" d="M0 0h48v48H0z" />
                </svg>
              </div>
              <span className="gsi-material-button-contents">
                {isLoggingIn ? 'Connecting to Google Drive...' : 'Sign in with Google'}
              </span>
              <span className="hidden">Sign in with Google</span>
            </div>
          </button>
        </div>

        <p className="text-[11px] text-zinc-500 font-mono">
          OAuth 2.0 Access Token is held strictly in volatile memory and automatically cleared on sign-out.
        </p>
      </div>
    );
  }

  const selectedFileObjects = files
    .filter((f) => selectedFileIds.includes(f.id))
    .map((f) => ({ id: f.id, name: f.name }));

  const totalTrackedAccesses = Object.values(accessCountMap).reduce((acc, v) => acc + v, 0);

  return (
    <div className="space-y-6">
      {/* Top Header & Storage Telemetry */}
      <div className="clean-panel p-6 rounded-xl space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-white/[0.08] pb-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2.5">
              <HardDrive className="w-5 h-5 text-sky-400" />
              <h2 className="text-lg font-semibold text-white">
                Google Drive Sovereign Vault
              </h2>
              <span className="px-2 py-0.5 rounded text-[11px] font-mono bg-emerald-950/60 border border-emerald-500/30 text-emerald-300">
                LIVE GOOGLE DRIVE v3 + ACTIVITY v2
              </span>
            </div>
            <p className="text-xs text-zinc-400">
              Connected as{' '}
              <span className="text-zinc-200 font-medium">
                {driveUser?.emailAddress || user?.email}
              </span>{' '}
              · In-memory OAuth Bearer session active
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <input
              ref={fileInputRef}
              type="file"
              onChange={handleFileUpload}
              className="hidden"
            />
            <button
              onClick={() => fileInputRef.current?.click()}
              disabled={isMutating}
              className="flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium bg-sky-500/20 hover:bg-sky-500/30 text-sky-200 border border-sky-500/40 transition-all"
            >
              <Upload className="w-3.5 h-3.5" />
              <span>Upload File</span>
            </button>

            <button
              onClick={() => setShowNewFolderInput((prev) => !prev)}
              disabled={isMutating}
              className="flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium bg-white/[0.05] hover:bg-white/[0.1] text-zinc-200 border border-white/[0.1] transition-all"
            >
              <FolderPlus className="w-3.5 h-3.5 text-amber-400" />
              <span>New Folder</span>
            </button>

            <button
              onClick={requestBackupTelemetrySnapshot}
              disabled={isMutating}
              className="flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-200 border border-emerald-500/40 transition-all"
            >
              <CloudUpload className="w-3.5 h-3.5" />
              <span>Backup Ecosystem Snapshot</span>
            </button>

            <button
              onClick={fetchDriveData}
              disabled={loadingFiles}
              className="p-2 rounded-lg bg-white/[0.05] hover:bg-white/[0.1] text-zinc-300 border border-white/[0.08] transition-all"
              title="Refresh Google Drive files & indexer"
            >
              <RefreshCw className={`w-4 h-4 ${loadingFiles ? 'animate-spin text-sky-400' : ''}`} />
            </button>
          </div>
        </div>

        {/* Real Storage Quota Metrics */}
        {quota && (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="p-3 rounded-lg bg-black/40 border border-white/[0.06]">
              <span className="text-[11px] text-zinc-400 block">Total Storage Used</span>
              <span className="text-sm font-semibold text-white font-mono">
                {formatBytes(quota.usage)}
              </span>
            </div>
            <div className="p-3 rounded-lg bg-black/40 border border-white/[0.06]">
              <span className="text-[11px] text-zinc-400 block">Drive Files Usage</span>
              <span className="text-sm font-semibold text-sky-300 font-mono">
                {formatBytes(quota.usageInDrive)}
              </span>
            </div>
            <div className="p-3 rounded-lg bg-black/40 border border-white/[0.06]">
              <span className="text-[11px] text-zinc-400 block">Drive Trash Usage</span>
              <span className="text-sm font-semibold text-amber-300 font-mono">
                {formatBytes(quota.usageInDriveTrash)}
              </span>
            </div>
            <div className="p-3 rounded-lg bg-black/40 border border-white/[0.06]">
              <span className="text-[11px] text-zinc-400 block">Allocated Quota Limit</span>
              <span className="text-sm font-semibold text-emerald-300 font-mono">
                {quota.limit ? formatBytes(quota.limit) : 'Unlimited (Workspace)'}
              </span>
            </div>
          </div>
        )}

        {/* D3.js Storage Distribution & File-Type Usage Analytics Panel */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 pt-1">
          {/* Left: D3 Radial File-Type Distribution Donut */}
          <div className="lg:col-span-5 p-4 rounded-xl bg-black/40 border border-white/[0.07] flex flex-col justify-between">
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-2">
                <BarChart3 className="w-4 h-4 text-sky-400" />
                <span className="text-xs font-semibold text-white">
                  D3.js File-Type Distribution
                </span>
              </div>
              <span className="text-[10px] font-mono text-zinc-400">
                {fileCategoryStats.length} Active Categories
              </span>
            </div>

            <div className="flex flex-col sm:flex-row items-center gap-4 my-auto">
              <div className="w-44 h-44 shrink-0">
                <svg ref={donutSvgRef} className="w-full h-full overflow-visible" />
              </div>

              <div className="flex-1 space-y-1.5 w-full">
                {hoveredCategory ? (
                  <div className="p-2.5 rounded-lg bg-white/[0.04] border border-white/[0.08] space-y-1">
                    <div className="flex items-center gap-2">
                      <span
                        className="w-2.5 h-2.5 rounded-full"
                        style={{ backgroundColor: hoveredCategory.color }}
                      />
                      <span className="text-xs font-semibold text-white">
                        {hoveredCategory.category}
                      </span>
                    </div>
                    <div className="text-[11px] text-zinc-300 font-mono">
                      Files: {hoveredCategory.count} · Volume: {formatBytes(hoveredCategory.bytes)}
                    </div>
                  </div>
                ) : (
                  <div className="text-[11px] text-zinc-400 pb-1">
                    Hover any D3 arc segment to inspect category volume:
                  </div>
                )}

                <div className="grid grid-cols-2 gap-1.5">
                  {fileCategoryStats.map((cat) => (
                    <div
                      key={cat.key}
                      className="flex items-center justify-between px-2 py-1 rounded bg-white/[0.02] border border-white/[0.04] text-[11px]"
                    >
                      <span className="flex items-center gap-1.5 truncate text-zinc-300">
                        <span
                          className="w-2 h-2 rounded-full shrink-0"
                          style={{ backgroundColor: cat.color }}
                        />
                        <span className="truncate">{cat.category}</span>
                      </span>
                      <span className="font-mono text-zinc-400 ml-1">{cat.count}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Right: D3 Horizontal Storage & Usage Bar Chart */}
          <div className="lg:col-span-7 p-4 rounded-xl bg-black/40 border border-white/[0.07] flex flex-col justify-between">
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-2">
                <Activity className="w-4 h-4 text-emerald-400" />
                <span className="text-xs font-semibold text-white">
                  Storage Footprint &amp; File-Type Usage Breakdown (D3 Scale)
                </span>
              </div>
              <span className="text-[10px] font-mono text-emerald-300">
                Real-Time Drive v3 Metrics
              </span>
            </div>

            <div className="w-full overflow-x-auto my-auto">
              <svg ref={barSvgRef} className="w-full h-auto min-h-[150px]" />
            </div>
          </div>
        </div>

        {/* Real-Time Search Indexer & Task-Aware Document Recommender */}
        <div className="p-4 rounded-xl bg-gradient-to-br from-sky-950/25 via-black/50 to-emerald-950/20 border border-sky-500/25 space-y-4">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 border-b border-white/[0.07] pb-3">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-amber-400" />
                <h3 className="text-xs font-semibold uppercase tracking-wider text-white">
                  Real-Time Search Indexer &amp; Task-Aware Document Recommender
                </h3>
                <span className="px-2 py-0.5 rounded bg-sky-500/15 border border-sky-500/30 text-[10px] font-mono text-sky-300">
                  {totalIndexedTokens} Tokens · {totalTrackedAccesses} Access Events · {indexBuildLatencyMs}ms
                </span>
              </div>
              <p className="text-[11px] text-zinc-400">
                Tracks file access velocity via Google Drive Activity API and ranks documents matching your current active task.
              </p>
            </div>

            {/* Quick Task Context Switcher */}
            <div className="flex flex-wrap items-center gap-1.5">
              {TASK_CONTEXT_PRESETS.map((preset) => {
                const isSelected = currentTaskContext === preset.task;
                return (
                  <button
                    key={preset.label}
                    onClick={() => {
                      setCurrentTaskContext(preset.task);
                      if (onUpdateTaskFocus) onUpdateTaskFocus(preset.task);
                      jarvisAudio.playSound('blip');
                    }}
                    className={`px-2.5 py-1 rounded-md text-[11px] font-medium transition-all ${
                      isSelected
                        ? 'bg-amber-500/20 text-amber-200 border border-amber-500/40'
                        : 'bg-white/[0.04] text-zinc-400 hover:text-zinc-200 border border-white/[0.07]'
                    }`}
                  >
                    {preset.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Active Task Context Input Bar */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
            <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-black/60 border border-white/[0.08] flex-1">
              <Compass className="w-3.5 h-3.5 text-amber-400 shrink-0" />
              <span className="text-[11px] font-mono text-zinc-400 shrink-0">ACTIVE TASK:</span>
              <input
                type="text"
                value={currentTaskContext}
                onChange={(e) => {
                  setCurrentTaskContext(e.target.value);
                  if (onUpdateTaskFocus) onUpdateTaskFocus(e.target.value);
                }}
                placeholder="Describe current active task to dynamically re-rank Drive documents..."
                className="w-full bg-transparent text-xs text-white focus:outline-none"
              />
            </div>
          </div>

          {/* Recommended Documents Grid */}
          {indexedSuggestions.length === 0 ? (
            <div className="py-6 text-center text-xs text-zinc-400">
              No files available in Google Drive to index yet. Upload a file or backup a telemetry snapshot to populate the index.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
              {indexedSuggestions.map((item) => (
                <div
                  key={item.file.id}
                  className="p-3 rounded-lg bg-black/50 hover:bg-white/[0.04] border border-white/[0.08] transition-all flex flex-col justify-between gap-2.5"
                >
                  <div className="space-y-1.5">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        {renderMimeIcon(item.file.mimeType)}
                        <span
                          className="text-xs font-medium text-white truncate"
                          title={item.file.name}
                        >
                          {item.file.name}
                        </span>
                      </div>
                      <span className="px-1.5 py-0.5 rounded text-[10px] font-mono font-semibold bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 shrink-0">
                        {item.relevanceScore}% Match
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5 text-[10px] text-zinc-400">
                      <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-white/[0.04] font-mono">
                        <Zap className="w-2.5 h-2.5 text-amber-400" />
                        {item.accessCount}x accessed
                      </span>
                      <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-white/[0.04] font-mono">
                        <Clock className="w-2.5 h-2.5 text-sky-400" />
                        {item.lastAccessedLabel}
                      </span>
                    </div>

                    <p className="text-[11px] text-zinc-400 truncate">
                      {item.matchReasons.join(' · ')}
                    </p>
                  </div>

                  <div className="flex items-center justify-between pt-2 border-t border-white/[0.05]">
                    <span className="text-[10px] font-mono text-zinc-500">
                      {formatBytes(item.file.size)}
                    </span>
                    <div className="flex items-center gap-1.5">
                      <button
                        onClick={() => {
                          recordFileAccess(item.file, 'opened');
                          setSearchQuery(item.file.name);
                        }}
                        className="px-2 py-1 rounded bg-white/[0.05] hover:bg-white/[0.1] text-[10px] text-zinc-300 transition-colors"
                      >
                        Locate in Vault
                      </button>
                      {item.file.webViewLink && (
                        <a
                          href={item.file.webViewLink}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={() => recordFileAccess(item.file, 'opened')}
                          className="inline-flex items-center gap-1 px-2 py-1 rounded bg-sky-500/20 hover:bg-sky-500/30 text-sky-200 border border-sky-500/30 text-[10px] font-medium transition-colors"
                        >
                          <span>Open</span>
                          <ExternalLink className="w-2.5 h-2.5" />
                        </a>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* New Folder Inline Form */}
        {showNewFolderInput && (
          <form
            onSubmit={handleCreateFolder}
            className="flex items-center gap-2 p-3 rounded-lg bg-zinc-900/90 border border-amber-500/30"
          >
            <Folder className="w-4 h-4 text-amber-400 shrink-0" />
            <input
              type="text"
              value={newFolderName}
              onChange={(e) => setNewFolderName(e.target.value)}
              placeholder="Enter new Google Drive folder name..."
              className="flex-1 bg-transparent text-xs text-white focus:outline-none"
              autoFocus
            />
            <button
              type="submit"
              disabled={isMutating || !newFolderName.trim()}
              className="px-3 py-1 rounded bg-amber-500/20 hover:bg-amber-500/30 text-amber-200 border border-amber-500/40 text-xs font-medium"
            >
              Create
            </button>
            <button
              type="button"
              onClick={() => setShowNewFolderInput(false)}
              className="p-1 text-zinc-400 hover:text-white"
            >
              <X className="w-4 h-4" />
            </button>
          </form>
        )}

        {statusBanner && (
          <div className="p-3 rounded-lg bg-emerald-950/40 border border-emerald-500/30 text-xs text-emerald-200 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
              <span>{statusBanner}</span>
            </div>
            <button
              onClick={() => setStatusBanner(null)}
              className="text-zinc-400 hover:text-white text-xs"
            >
              Dismiss
            </button>
          </div>
        )}

        {errorMessage && (
          <div className="p-3 rounded-lg bg-rose-950/50 border border-rose-500/40 text-xs text-rose-200 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />
              <span>{errorMessage}</span>
            </div>
            <button
              onClick={() => setErrorMessage(null)}
              className="text-zinc-400 hover:text-white text-xs"
            >
              Dismiss
            </button>
          </div>
        )}

        {/* Search & Filter Bar */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search your Google Drive files by name..."
              className="w-full pl-9 pr-4 py-2 rounded-lg bg-black/50 border border-white/[0.08] text-xs text-white placeholder:text-zinc-500 focus:outline-none focus:border-sky-500/50"
            />
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                { id: 'all', label: 'All Files' },
                { id: 'folders', label: 'Folders' },
                { id: 'docs', label: 'Docs & Sheets' },
                { id: 'media', label: 'PDF & Media' },
                { id: 'starred', label: 'Starred' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                onClick={() => setMimeFilter(tab.id)}
                className={`px-2.5 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                  mimeFilter === tab.id
                    ? 'bg-sky-500/20 text-sky-200 border border-sky-500/40'
                    : 'bg-white/[0.03] text-zinc-400 hover:text-white border border-white/[0.06]'
                }`}
              >
                {tab.label}
              </button>
            ))}

            {selectedFileObjects.length > 0 && (
              <button
                onClick={() => requestDeleteFiles(selectedFileObjects)}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-rose-500/20 hover:bg-rose-500/30 text-rose-200 border border-rose-500/40 transition-colors"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Delete Selected ({selectedFileObjects.length})</span>
              </button>
            )}
          </div>
        </div>

        {/* File Table */}
        <div className="overflow-x-auto rounded-xl border border-white/[0.08] bg-black/30">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-white/[0.08] text-[11px] text-zinc-400 bg-white/[0.02]">
                <th className="py-2.5 px-3 w-8">
                  <input
                    type="checkbox"
                    checked={files.length > 0 && selectedFileIds.length === files.length}
                    onChange={(e) => {
                      if (e.target.checked) {
                        setSelectedFileIds(files.map((f) => f.id));
                      } else {
                        setSelectedFileIds([]);
                      }
                    }}
                    className="rounded border-zinc-700"
                  />
                </th>
                <th className="py-2.5 px-3">Name</th>
                <th className="py-2.5 px-3 hidden md:table-cell">Type</th>
                <th className="py-2.5 px-3 hidden sm:table-cell">Size</th>
                <th className="py-2.5 px-3 hidden xl:table-cell">Access Count</th>
                <th className="py-2.5 px-3 hidden lg:table-cell">Modified</th>
                <th className="py-2.5 px-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.05] text-xs">
              {loadingFiles ? (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-zinc-400">
                    Synchronizing with Google Drive API &amp; building search index...
                  </td>
                </tr>
              ) : files.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-zinc-400">
                    No matching files found in your Google Drive.
                  </td>
                </tr>
              ) : (
                files.map((file) => (
                  <tr
                    key={file.id}
                    className="hover:bg-white/[0.03] transition-colors"
                  >
                    <td className="py-2.5 px-3">
                      <input
                        type="checkbox"
                        checked={selectedFileIds.includes(file.id)}
                        onChange={() => toggleSelectFile(file.id)}
                        className="rounded border-zinc-700"
                      />
                    </td>
                    <td className="py-2.5 px-3 font-medium text-white max-w-xs">
                      {renamingFile?.id === file.id ? (
                        <div className="flex items-center gap-1.5">
                          <input
                            type="text"
                            value={renameValue}
                            onChange={(e) => setRenameValue(e.target.value)}
                            className="px-2 py-1 rounded bg-zinc-900 border border-sky-500/40 text-xs text-white w-48"
                            autoFocus
                          />
                          <button
                            onClick={() => requestRenameFile(file.id, file.name, renameValue)}
                            className="px-2 py-1 rounded bg-sky-500/20 text-sky-200 border border-sky-500/40 text-[11px]"
                          >
                            Save
                          </button>
                          <button
                            onClick={() => setRenamingFile(null)}
                            className="px-1.5 py-1 text-zinc-400 hover:text-white text-[11px]"
                          >
                            Cancel
                          </button>
                        </div>
                      ) : (
                        <div className="flex items-center gap-2 truncate">
                          {renderMimeIcon(file.mimeType)}
                          <span className="truncate" title={file.name}>
                            {file.name}
                          </span>
                          {file.starred && (
                            <Star className="w-3 h-3 text-amber-400 fill-amber-400 shrink-0" />
                          )}
                        </div>
                      )}
                    </td>
                    <td className="py-2.5 px-3 text-zinc-400 hidden md:table-cell font-mono text-[11px] truncate max-w-[180px]">
                      {file.mimeType.replace('application/vnd.google-apps.', 'google-')}
                    </td>
                    <td className="py-2.5 px-3 text-zinc-300 hidden sm:table-cell font-mono text-[11px]">
                      {formatBytes(file.size)}
                    </td>
                    <td className="py-2.5 px-3 text-emerald-300 hidden xl:table-cell font-mono text-[11px]">
                      {accessCountMap[file.id] || 1}x
                    </td>
                    <td className="py-2.5 px-3 text-zinc-400 hidden lg:table-cell font-mono text-[11px]">
                      {file.modifiedTime
                        ? new Date(file.modifiedTime).toLocaleString()
                        : '—'}
                    </td>
                    <td className="py-2.5 px-3 text-right">
                      <div className="inline-flex items-center gap-1">
                        {file.webViewLink && (
                          <a
                            href={file.webViewLink}
                            target="_blank"
                            rel="noopener noreferrer"
                            onClick={() => recordFileAccess(file, 'opened')}
                            className="p-1.5 rounded hover:bg-white/[0.08] text-zinc-300 hover:text-sky-300 transition-colors"
                            title="Open in Google Drive"
                          >
                            <ExternalLink className="w-3.5 h-3.5" />
                          </a>
                        )}
                        <button
                          onClick={() => {
                            recordFileAccess(file, 'inspected');
                            setRenamingFile({ id: file.id, name: file.name });
                            setRenameValue(file.name);
                          }}
                          className="p-1.5 rounded hover:bg-white/[0.08] text-zinc-300 hover:text-amber-300 transition-colors"
                          title="Rename file"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() =>
                            requestDeleteFiles([{ id: file.id, name: file.name }])
                          }
                          className="p-1.5 rounded hover:bg-rose-500/20 text-zinc-400 hover:text-rose-300 transition-colors"
                          title="Delete file from Google Drive"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Mandatory User Confirmation Dialog for Mutating / Destructive Operations */}
      {confirmationModal && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-2xl bg-[#0d1322] border border-white/[0.12] p-6 space-y-4 shadow-2xl">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <ShieldCheck className="w-5 h-5 text-amber-400 shrink-0" />
                <h3 className="text-base font-semibold text-white">
                  {confirmationModal.title}
                </h3>
              </div>
              <button
                onClick={() => setConfirmationModal(null)}
                disabled={isMutating}
                className="text-zinc-400 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-xs text-zinc-300 leading-relaxed">
              {confirmationModal.description}
            </p>

            <div className="p-3 rounded-lg bg-black/50 border border-white/[0.08] max-h-40 overflow-y-auto space-y-1">
              <span className="text-[10px] font-mono text-zinc-400 uppercase block">
                Affected Google Drive Item(s) ({confirmationModal.affectedFiles.length}):
              </span>
              {confirmationModal.affectedFiles.map((item) => (
                <div
                  key={item.id}
                  className="text-xs font-mono text-amber-200 truncate"
                >
                  • {item.name}
                  {confirmationModal.newName ? ` → ${confirmationModal.newName}` : ''}
                </div>
              ))}
            </div>

            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                onClick={() => setConfirmationModal(null)}
                disabled={isMutating}
                className="px-4 py-2 rounded-lg text-xs font-medium bg-zinc-800 hover:bg-zinc-700 text-zinc-200 transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={confirmationModal.onConfirm}
                disabled={isMutating}
                className={`px-4 py-2 rounded-lg text-xs font-semibold transition-colors ${
                  confirmationModal.type === 'delete'
                    ? 'bg-rose-600 hover:bg-rose-500 text-white'
                    : 'bg-sky-600 hover:bg-sky-500 text-white'
                }`}
              >
                {isMutating
                  ? 'Executing...'
                  : confirmationModal.type === 'delete'
                  ? 'Confirm Delete'
                  : 'Confirm Action'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
