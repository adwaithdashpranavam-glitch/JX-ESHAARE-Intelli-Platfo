import { useState, useRef, useCallback, useEffect } from 'react';

type ViewMode = 'standard' | 'focus' | 'godmode' | 'health' | 'execution';
type NodeState = 'idle' | 'hover' | 'selected' | 'running' | 'success' | 'warning' | 'error' | 'disabled' | 'waiting';

interface ArchitectureNode {
  id: string;
  type: 'user' | 'core' | 'engine' | 'planner' | 'agent' | 'router' | 'database' | 'workflow' | 'approval';
  label: string;
  sublabel?: string;
  icon: string;
  x: number;
  y: number;
  color: string;
  state: NodeState;
  description: string;
  metrics?: Record<string, string | number>;
  tools?: string[];
}

interface Connection {
  id: string;
  from: string;
  to: string;
  label?: string;
  color: string;
  animated?: boolean;
  state?: 'idle' | 'active' | 'completed' | 'blocked' | 'error';
}

// Architecture nodes with GPU-style positioning
const initialNodes: ArchitectureNode[] = [
  // Level 1: User
  { 
    id: 'user', 
    type: 'user', 
    label: 'User', 
    sublabel: 'Human Control',
    icon: '👤', 
    x: 560, 
    y: 100, 
    color: '#38BDF8',
    state: 'idle',
    description: 'Human operator with final authority over all high-risk actions',
    metrics: { 'Authority': 'Final' }
  },
  
  // Level 2: JARVIS Core
  { 
    id: 'jarvis', 
    type: 'core', 
    label: 'JARVIS Core', 
    sublabel: 'AI Operating System',
    icon: '🤖', 
    x: 560, 
    y: 260, 
    color: '#38BDF8',
    state: 'running',
    description: 'Central AI operating system orchestrating all components',
    metrics: { 'Uptime': '99.99%', 'Latency': '23ms', 'Active Agents': 6 }
  },
  
  // Level 3: Intent + Policy
  { 
    id: 'intent', 
    type: 'engine', 
    label: 'Intent Engine', 
    sublabel: 'What does the user want?',
    icon: '🎯', 
    x: 360, 
    y: 420, 
    color: '#F59E0B',
    state: 'running',
    description: 'Classifies and understands user requests',
    metrics: { 'Requests/min': '2.4k' }
  },
  { 
    id: 'policy', 
    type: 'engine', 
    label: 'Policy Engine', 
    sublabel: 'Can this action be performed?',
    icon: '🛡️', 
    x: 760, 
    y: 420, 
    color: '#EF4444',
    state: 'idle',
    description: 'Permission and compliance checks',
    metrics: { 'Checks/min': '1.8k' }
  },
  
  // Level 4: Master Planner (Central)
  { 
    id: 'planner', 
    type: 'planner', 
    label: 'Master Planner', 
    sublabel: 'Task Orchestration',
    icon: '📋', 
    x: 560, 
    y: 580, 
    color: '#5E2BFF',
    state: 'running',
    description: 'Decomposes tasks and orchestrates agent execution',
    metrics: { 'Active Tasks': 6, 'Connected Tools': 14, 'Running Workflows': 3, 'Pending Approvals': 2 }
  },
  
  // Level 5: Agents
  { 
    id: 'agent-business', 
    type: 'agent', 
    label: 'Business Agent', 
    icon: '💼', 
    x: 140, 
    y: 760, 
    color: '#3B82F6',
    state: 'running',
    description: 'Business operations and strategy',
    tools: ['CRM', 'Analytics', 'Reports'],
    metrics: { 'Model': 'GPT-4', 'Tasks': 45 }
  },
  { 
    id: 'agent-ops', 
    type: 'agent', 
    label: 'Operations Agent', 
    icon: '⚙️', 
    x: 300, 
    y: 760, 
    color: '#22C55E',
    state: 'running',
    description: 'Daily operations management',
    tools: ['Scheduling', 'Notifications', 'Workflows'],
    metrics: { 'Model': 'Claude', 'Tasks': 128 }
  },
  { 
    id: 'agent-code', 
    type: 'agent', 
    label: 'Coding Agent', 
    icon: '💻', 
    x: 460, 
    y: 760, 
    color: '#8B5CF6',
    state: 'running',
    description: 'Software development and debugging',
    tools: ['GitHub', 'VS Code', 'Terminal'],
    metrics: { 'Model': 'Codex', 'Tasks': 89 }
  },
  { 
    id: 'agent-data', 
    type: 'agent', 
    label: 'Data Agent', 
    icon: '📊', 
    x: 620, 
    y: 760, 
    color: '#F59E0B',
    state: 'running',
    description: 'Analytics and data processing',
    tools: ['SQL', 'BigQuery', 'Sheets'],
    metrics: { 'Model': 'GPT-4', 'Tasks': 67 }
  },
  { 
    id: 'agent-research', 
    type: 'agent', 
    label: 'Research Agent', 
    icon: '🔍', 
    x: 780, 
    y: 760, 
    color: '#EC4899',
    state: 'idle',
    description: 'Web research and information gathering',
    tools: ['Web Search', 'Exa', 'Knowledge'],
    metrics: { 'Model': 'GPT-4', 'Tasks': 23 }
  },
  { 
    id: 'agent-devops', 
    type: 'agent', 
    label: 'DevOps Agent', 
    icon: '🔧', 
    x: 940, 
    y: 760, 
    color: '#0EA5E9',
    state: 'running',
    description: 'Infrastructure and deployment',
    tools: ['Docker', 'AWS', 'Vercel'],
    metrics: { 'Model': 'Claude', 'Tasks': 56 }
  },
  
  // Level 6: Routers & Infrastructure
  { 
    id: 'llm-router', 
    type: 'router', 
    label: 'LLM Router', 
    sublabel: 'Model Selection',
    icon: '🧠', 
    x: 200, 
    y: 960, 
    color: '#8B5CF6',
    state: 'running',
    description: 'Routes to optimal AI model based on task requirements',
    metrics: { 'Models': 8, 'Requests/hr': '2.4k' }
  },
  { 
    id: 'mcp-router', 
    type: 'router', 
    label: 'MCP Router', 
    sublabel: 'Tool Discovery',
    icon: '🔗', 
    x: 400, 
    y: 960, 
    color: '#22D3EE',
    state: 'running',
    description: 'Discovers and routes to MCP tools and servers',
    metrics: { 'Servers': 12, 'Tools': 89 }
  },
  { 
    id: 'api-gateway', 
    type: 'router', 
    label: 'API Gateway', 
    sublabel: 'External APIs',
    icon: '🌐', 
    x: 600, 
    y: 960, 
    color: '#0EA5E9',
    state: 'running',
    description: 'Manages external API integrations',
    metrics: { 'Endpoints': 47, 'RPS': '1.2k' }
  },
  { 
    id: 'knowledge', 
    type: 'router', 
    label: 'Knowledge Base', 
    sublabel: 'RAG & Memory',
    icon: '📚', 
    x: 800, 
    y: 960, 
    color: '#A855F7',
    state: 'idle',
    description: 'Retrieval-augmented generation and memory',
    metrics: { 'Documents': '12k', 'Queries/hr': '890' }
  },
  
  // Level 7: Data & Execution
  { 
    id: 'database', 
    type: 'database', 
    label: 'Database', 
    sublabel: 'PostgreSQL + Redis',
    icon: '💾', 
    x: 300, 
    y: 1140, 
    color: '#22C55E',
    state: 'idle',
    description: 'Primary data storage and caching',
    metrics: { 'Size': '2.4GB', 'Queries/s': '450' }
  },
  { 
    id: 'workflow', 
    type: 'workflow', 
    label: 'Workflow Engine', 
    sublabel: 'Automation',
    icon: '⚡', 
    x: 560, 
    y: 1140, 
    color: '#F59E0B',
    state: 'running',
    description: 'Executes automated workflows and processes',
    metrics: { 'Active': 7, 'Completed': 892 }
  },
  { 
    id: 'approval', 
    type: 'approval', 
    label: 'Approval Gate', 
    sublabel: 'Human Control',
    icon: '✅', 
    x: 820, 
    y: 1140, 
    color: '#EAB308',
    state: 'waiting',
    description: 'Human approval for high-risk actions',
    metrics: { 'Pending': 2, 'Approved Today': 14 }
  },
];

const initialConnections: Connection[] = [
  { id: 'c1', from: 'user', to: 'jarvis', label: 'Request', color: '#38BDF8', animated: true, state: 'active' },
  { id: 'c2', from: 'jarvis', to: 'intent', label: 'Parse', color: '#F59E0B', state: 'active' },
  { id: 'c3', from: 'jarvis', to: 'policy', label: 'Check', color: '#EF4444', state: 'idle' },
  { id: 'c4', from: 'intent', to: 'planner', label: 'Intent', color: '#F59E0B', state: 'active' },
  { id: 'c5', from: 'policy', to: 'planner', label: 'Permission', color: '#EF4444', state: 'idle' },
  { id: 'c6', from: 'planner', to: 'agent-business', color: '#3B82F6', state: 'active' },
  { id: 'c7', from: 'planner', to: 'agent-ops', color: '#22C55E', state: 'active' },
  { id: 'c8', from: 'planner', to: 'agent-code', color: '#8B5CF6', state: 'active' },
  { id: 'c9', from: 'planner', to: 'agent-data', color: '#F59E0B', state: 'active' },
  { id: 'c10', from: 'planner', to: 'agent-research', color: '#EC4899', state: 'idle' },
  { id: 'c11', from: 'planner', to: 'agent-devops', color: '#0EA5E9', state: 'active' },
  { id: 'c12', from: 'agent-business', to: 'llm-router', color: '#8B5CF6', state: 'active' },
  { id: 'c13', from: 'agent-ops', to: 'mcp-router', color: '#22D3EE', state: 'active' },
  { id: 'c14', from: 'agent-code', to: 'api-gateway', color: '#0EA5E9', state: 'active' },
  { id: 'c15', from: 'agent-data', to: 'knowledge', color: '#A855F7', state: 'idle' },
  { id: 'c16', from: 'agent-research', to: 'knowledge', color: '#A855F7', state: 'idle' },
  { id: 'c17', from: 'agent-devops', to: 'mcp-router', color: '#22D3EE', state: 'active' },
  { id: 'c18', from: 'llm-router', to: 'database', color: '#8B5CF6', state: 'idle' },
  { id: 'c19', from: 'mcp-router', to: 'workflow', color: '#22D3EE', state: 'active' },
  { id: 'c20', from: 'api-gateway', to: 'workflow', color: '#0EA5E9', state: 'active' },
  { id: 'c21', from: 'knowledge', to: 'database', color: '#A855F7', state: 'idle' },
  { id: 'c22', from: 'workflow', to: 'approval', color: '#EAB308', animated: true, state: 'blocked' },
];

export default function CircuitBoardView() {
  const [nodes, setNodes] = useState<ArchitectureNode[]>(initialNodes);
  const [selectedNode, setSelectedNode] = useState<string | null>(null);
  const [hoveredNode, setHoveredNode] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<ViewMode>('standard');
  
  // Canvas controls
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });
  const [draggedNode, setDraggedNode] = useState<string | null>(null);
  
  // UI state
  const [showMiniMap, setShowMiniMap] = useState(true);
  
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLDivElement>(null);

  // Mouse handlers
  const handleCanvasMouseDown = useCallback((e: React.MouseEvent) => {
    if (e.target === canvasRef.current || (e.target as HTMLElement).classList.contains('canvas-bg')) {
      setIsDragging(true);
      setDragStart({ x: e.clientX - pan.x, y: e.clientY - pan.y });
      setSelectedNode(null);
    }
  }, [pan]);

  const handleCanvasMouseMove = useCallback((e: React.MouseEvent) => {
    if (isDragging) {
      setPan({ x: e.clientX - dragStart.x, y: e.clientY - dragStart.y });
    }
    if (draggedNode) {
      const rect = containerRef.current?.getBoundingClientRect();
      if (rect) {
        const x = (e.clientX - rect.left - pan.x) / zoom;
        const y = (e.clientY - rect.top - pan.y) / zoom;
        setNodes(prev => prev.map(n => n.id === draggedNode ? { ...n, x, y } : n));
      }
    }
  }, [isDragging, dragStart, draggedNode, pan, zoom]);

  const handleCanvasMouseUp = useCallback(() => {
    setIsDragging(false);
    setDraggedNode(null);
  }, []);

  const handleWheel = useCallback((e: React.WheelEvent) => {
    e.preventDefault();
    const delta = e.deltaY > 0 ? 0.95 : 1.05;
    setZoom(prev => Math.min(Math.max(prev * delta, 0.3), 2));
  }, []);

  const handleNodeMouseDown = useCallback((nodeId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setDraggedNode(nodeId);
  }, []);

  const handleNodeClick = useCallback((nodeId: string) => {
    setSelectedNode(selectedNode === nodeId ? null : nodeId);
  }, [selectedNode]);

  const resetView = useCallback(() => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
  }, []);

  const getNodeById = (id: string) => nodes.find(n => n.id === id);

  const getConnectionPath = (conn: Connection) => {
    const from = getNodeById(conn.from);
    const to = getNodeById(conn.to);
    if (!from || !to) return '';
    
    const dx = to.x - from.x;
    const dy = to.y - from.y;
    const midX = from.x + dx * 0.5;
    const midY = from.y + dy * 0.5;
    
    if (Math.abs(dx) > Math.abs(dy) * 1.5) {
      return `M ${from.x} ${from.y} C ${midX} ${from.y}, ${midX} ${to.y}, ${to.x} ${to.y}`;
    } else if (Math.abs(dy) > Math.abs(dx) * 1.5) {
      return `M ${from.x} ${from.y} C ${from.x} ${midY}, ${to.x} ${midY}, ${to.x} ${to.y}`;
    }
    return `M ${from.x} ${from.y} Q ${midX} ${midY}, ${to.x} ${to.y}`;
  };

  const selectedNodeData = selectedNode ? getNodeById(selectedNode) : null;

  const getStatusDotColor = (state: NodeState) => {
    switch (state) {
      case 'running': return 'processing';
      case 'waiting': return 'waiting';
      case 'error': return 'error';
      case 'disabled': return 'offline';
      default: return 'online';
    }
  };

  return (
    <div className="w-full h-full flex flex-col" style={{ background: 'var(--bg-deep-1)' }}>
      {/* Ambient Background */}
      <div className="absolute inset-0 ambient-bg pointer-events-none" style={{
        background: 'radial-gradient(circle at 50% 42%, var(--bg-deep-2) 0%, var(--bg-deep-1) 52%, #000000 100%)',
      }} />

      {/* Top Status Bar */}
      <div className="h-14 border-b flex items-center justify-between px-6 relative z-10 glass">
        <div className="flex items-center gap-6">
          <div className="flex items-center gap-2">
            <div className="status-dot online" />
            <span className="text-sm font-medium" style={{ color: 'var(--text-primary)' }}>Online</span>
          </div>
          <div className="text-sm" style={{ color: 'var(--text-secondary)' }}>
            System Health <span className="font-semibold" style={{ color: 'var(--color-healthy)' }}>98%</span>
          </div>
          <div className="text-sm" style={{ color: 'var(--text-secondary)' }}>
            <span className="font-semibold" style={{ color: 'var(--text-primary)' }}>6</span> Agents Active
          </div>
          <div className="text-sm" style={{ color: 'var(--text-secondary)' }}>
            <span className="font-semibold" style={{ color: 'var(--text-primary)' }}>3</span> Workflows Running
          </div>
          <div className="text-sm" style={{ color: 'var(--text-secondary)' }}>
            <span className="font-semibold" style={{ color: 'var(--color-approval)' }}>2</span> Approvals
          </div>
        </div>
        <div className="text-sm" style={{ color: 'var(--text-muted)' }}>
          {new Date().toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })}
        </div>
      </div>

      {/* Main Canvas Area */}
      <div className="flex-1 flex overflow-hidden relative">
        {/* Canvas */}
        <div
          ref={containerRef}
          className="flex-1 relative overflow-hidden"
          onMouseDown={handleCanvasMouseDown}
          onMouseMove={handleCanvasMouseMove}
          onMouseUp={handleCanvasMouseUp}
          onMouseLeave={handleCanvasMouseUp}
          onWheel={handleWheel}
        >
          {/* Grid Background */}
          <div className="absolute inset-0 canvas-grid opacity-30" />

          {/* View Mode Tabs */}
          <div className="absolute top-4 left-4 flex gap-1 p-1 rounded-xl glass z-20">
            {(['standard', 'focus', 'godmode', 'health', 'execution'] as ViewMode[]).map(mode => (
              <button
                key={mode}
                onClick={() => setViewMode(mode)}
                className={`px-4 py-2 rounded-lg text-xs font-medium transition-all ${
                  viewMode === mode ? 'btn-glass active' : 'btn-glass'
                }`}
                style={{ color: viewMode === mode ? 'var(--text-primary)' : 'var(--text-secondary)' }}
              >
                {mode.toUpperCase()}
              </button>
            ))}
          </div>

          {/* Canvas Toolbar */}
          <div className="absolute top-4 right-4 flex flex-col gap-2 z-20">
            <div className="canvas-toolbar p-2 flex flex-col gap-2">
              <button onClick={() => setZoom(z => Math.min(z * 1.2, 2))} className="btn-glass w-10 h-10 flex items-center justify-center text-sm">+</button>
              <div className="text-xs text-center py-1" style={{ color: 'var(--text-secondary)' }}>{Math.round(zoom * 100)}%</div>
              <button onClick={() => setZoom(z => Math.max(z * 0.8, 0.3))} className="btn-glass w-10 h-10 flex items-center justify-center text-sm">−</button>
            </div>
            <div className="canvas-toolbar p-2 flex flex-col gap-2">
              <button onClick={resetView} className="btn-glass w-10 h-10 flex items-center justify-center text-xs" title="Reset view">↺</button>
            </div>
          </div>

          {/* SVG Canvas */}
          <div
            ref={canvasRef}
            className="absolute inset-0 canvas-bg"
            style={{
              transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
              transformOrigin: '0 0',
            }}
          >
            <svg width="1200" height="1300" className="absolute inset-0">
              <defs>
                <marker id="arrowhead" markerWidth="10" markerHeight="10" refX="9" refY="3" orient="auto">
                  <polygon points="0 0, 10 3, 0 6" fill="rgba(255,255,255,0.3)" />
                </marker>
                <filter id="glow">
                  <feGaussianBlur stdDeviation="4" result="coloredBlur"/>
                  <feMerge>
                    <feMergeNode in="coloredBlur"/>
                    <feMergeNode in="SourceGraphic"/>
                  </feMerge>
                </filter>
              </defs>

              {/* Connections */}
              {initialConnections.map(conn => {
                const path = getConnectionPath(conn);
                const isHighlighted = hoveredNode === conn.from || hoveredNode === conn.to || 
                                      selectedNode === conn.from || selectedNode === conn.to;
                
                return (
                  <g key={conn.id}>
                    {/* Background glow */}
                    <path
                      d={path}
                      stroke={conn.color}
                      strokeWidth="6"
                      fill="none"
                      opacity={isHighlighted ? 0.3 : 0.1}
                      filter="url(#glow)"
                    />
                    {/* Main line */}
                    <path
                      d={path}
                      className={`connection-line ${conn.state === 'active' ? 'active' : ''} ${isHighlighted ? 'selected' : ''}`}
                      stroke={conn.color}
                      markerEnd="url(#arrowhead)"
                    />
                    {/* Animated data flow */}
                    {conn.animated && (
                      <path
                        d={path}
                        className="data-flow"
                        stroke={conn.color}
                        strokeWidth="3"
                        fill="none"
                        opacity={0.8}
                      />
                    )}
                    {/* Label */}
                    {conn.label && isHighlighted && (
                      <text
                        x={(getNodeById(conn.from)!.x + getNodeById(conn.to)!.x) / 2}
                        y={(getNodeById(conn.from)!.y + getNodeById(conn.to)!.y) / 2 - 10}
                        textAnchor="middle"
                        fontSize="11"
                        fill="var(--text-secondary)"
                        fontWeight="500"
                        style={{ textShadow: '0 0 8px rgba(0,0,0,0.8)' }}
                      >
                        {conn.label}
                      </text>
                    )}
                  </g>
                );
              })}
            </svg>

            {/* Nodes */}
            {nodes.map(node => {
              const isSelected = selectedNode === node.id;
              const isHovered = hoveredNode === node.id;
              
              return (
                <div
                  key={node.id}
                  className={`node-card absolute ${isSelected ? 'selected' : ''} ${node.state === 'running' ? 'running' : ''} ${draggedNode === node.id ? 'dragging' : ''}`}
                  style={{
                    left: node.x - 90,
                    top: node.y - 50,
                    width: 180,
                    minHeight: 100,
                  }}
                  onMouseDown={(e) => handleNodeMouseDown(node.id, e)}
                  onClick={() => handleNodeClick(node.id)}
                  onMouseEnter={() => setHoveredNode(node.id)}
                  onMouseLeave={() => setHoveredNode(null)}
                >
                  <div className="p-4 relative z-10">
                    <div className="flex items-start gap-3 mb-3">
                      <div className="text-3xl">{node.icon}</div>
                      <div className="flex-1 min-w-0">
                        <div className="text-sm font-semibold truncate" style={{ color: 'var(--text-primary)' }}>
                          {node.label}
                        </div>
                        {node.sublabel && (
                          <div className="text-xs truncate mt-0.5" style={{ color: 'var(--text-muted)' }}>
                            {node.sublabel}
                          </div>
                        )}
                      </div>
                    </div>
                    
                    <div className="flex items-center gap-2">
                      <div className={`status-dot ${getStatusDotColor(node.state)}`} />
                      <span className="text-xs capitalize" style={{ color: 'var(--text-secondary)' }}>
                        {node.state}
                      </span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Mini Map */}
          {showMiniMap && (
            <div className="absolute bottom-4 right-4 mini-map p-3 z-20" style={{ width: 220, height: 160 }}>
              <svg width="204" height="144" viewBox="0 0 1200 1300">
                {nodes.map(node => (
                  <circle
                    key={node.id}
                    cx={node.x}
                    cy={node.y}
                    r="10"
                    fill={node.color}
                    opacity={selectedNode === node.id ? 1 : 0.6}
                  />
                ))}
              </svg>
            </div>
          )}
        </div>

        {/* Inspector Panel */}
        {selectedNodeData && (
          <div className="inspector-panel w-80 overflow-y-auto relative z-10">
            <div className="p-6 border-b" style={{ borderColor: 'var(--glass-border)' }}>
              <div className="flex items-center justify-between mb-4">
                <div className="text-4xl">{selectedNodeData.icon}</div>
                <button onClick={() => setSelectedNode(null)} className="text-sm" style={{ color: 'var(--text-muted)' }}>✕</button>
              </div>
              <h2 className="text-xl font-semibold mb-1" style={{ color: 'var(--text-primary)' }}>
                {selectedNodeData.label}
              </h2>
              {selectedNodeData.sublabel && (
                <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>
                  {selectedNodeData.sublabel}
                </p>
              )}
            </div>

            <div className="p-6 space-y-6">
              <div>
                <h3 className="text-xs font-semibold uppercase tracking-wide mb-3" style={{ color: 'var(--text-muted)' }}>
                  Overview
                </h3>
                <p className="text-sm leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                  {selectedNodeData.description}
                </p>
              </div>

              <div>
                <h3 className="text-xs font-semibold uppercase tracking-wide mb-3" style={{ color: 'var(--text-muted)' }}>
                  Status
                </h3>
                <div className="flex items-center gap-2">
                  <div className={`status-dot ${getStatusDotColor(selectedNodeData.state)}`} />
                  <span className="text-sm capitalize" style={{ color: 'var(--text-primary)' }}>
                    {selectedNodeData.state}
                  </span>
                </div>
              </div>

              {selectedNodeData.metrics && (
                <div>
                  <h3 className="text-xs font-semibold uppercase tracking-wide mb-3" style={{ color: 'var(--text-muted)' }}>
                    Metrics
                  </h3>
                  <div className="space-y-2">
                    {Object.entries(selectedNodeData.metrics).map(([key, value]) => (
                      <div key={key} className="flex justify-between text-sm py-2 border-b" style={{ borderColor: 'var(--glass-border)' }}>
                        <span style={{ color: 'var(--text-secondary)' }}>{key}</span>
                        <span className="font-medium" style={{ color: 'var(--text-primary)' }}>{value}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {selectedNodeData.tools && (
                <div>
                  <h3 className="text-xs font-semibold uppercase tracking-wide mb-3" style={{ color: 'var(--text-muted)' }}>
                    Tools
                  </h3>
                  <div className="flex flex-wrap gap-2">
                    {selectedNodeData.tools.map(tool => (
                      <span key={tool} className="text-xs px-3 py-1.5 rounded-lg glass" style={{ color: 'var(--text-secondary)' }}>
                        {tool}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
