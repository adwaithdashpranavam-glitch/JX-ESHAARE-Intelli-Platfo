import { ViewType } from '../types';

interface Props {
  currentView: ViewType;
  onNavigate: (view: ViewType) => void;
  collapsed: boolean;
  onToggleCollapse: () => void;
}

export default function Navigation({ currentView, onNavigate, collapsed, onToggleCollapse }: Props) {
  const sections = [
    {
      title: 'JARVIS',
      items: [
        { view: 'briefing' as ViewType, icon: '☀️', label: 'Briefing' },
        { view: 'command' as ViewType, icon: '⌨️', label: 'Command' },
        { view: 'circuit' as ViewType, icon: '🔌', label: 'Architecture' },
      ],
    },
    {
      title: 'INTELLIGENCE',
      items: [
        { view: 'knowledge' as ViewType, icon: '📚', label: 'Knowledge' },
        { view: 'memory' as ViewType, icon: '🧠', label: 'Memory' },
      ],
    },
    {
      title: 'CONTROL',
      items: [
        { view: 'agents' as ViewType, icon: '🤖', label: 'Agents' },
        { view: 'workflows' as ViewType, icon: '⚡', label: 'Workflows' },
      ],
    },
    {
      title: 'OBSERVABILITY',
      items: [
        { view: 'audit' as ViewType, icon: '📜', label: 'Audit' },
        { view: 'compliance' as ViewType, icon: '⚖️', label: 'Compliance' },
      ],
    },
    {
      title: 'BUSINESS',
      items: [
        { view: 'eshoare' as ViewType, icon: '✈️', label: 'Eshaare Tours' },
      ],
    },
  ];

  return (
    <div 
      className={`h-full flex flex-col transition-all duration-300 ${collapsed ? 'w-16' : 'w-56'}`}
      style={{ 
        background: 'var(--bg-card)', 
        borderRight: '1px solid var(--border-default)',
      }}
    >
      {/* Logo */}
      <div className="h-14 flex items-center px-4 border-b" style={{ borderColor: 'var(--border-default)' }}>
        <div className="flex items-center gap-3">
          <div 
            className="w-8 h-8 rounded-lg flex items-center justify-center text-white font-bold text-sm"
            style={{ background: 'linear-gradient(135deg, #3B82F6, #8B5CF6)' }}
          >
            J
          </div>
          {!collapsed && (
            <div>
              <div className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>JARVIS</div>
              <div className="text-xs" style={{ color: 'var(--text-tertiary)' }}>AI Operating System</div>
            </div>
          )}
        </div>
      </div>

      {/* Navigation Sections */}
      <nav className="flex-1 overflow-y-auto py-2">
        {sections.map((section, idx) => (
          <div key={idx} className="mb-4">
            {!collapsed && (
              <div className="px-4 py-2 text-xs font-semibold uppercase tracking-wide" style={{ color: 'var(--text-tertiary)' }}>
                {section.title}
              </div>
            )}
            {section.items.map(item => (
              <button
                key={item.view}
                onClick={() => onNavigate(item.view)}
                className="w-full flex items-center gap-3 px-4 py-2 transition-colors"
                style={{
                  background: currentView === item.view ? 'var(--bg-hover)' : 'transparent',
                  color: currentView === item.view ? 'var(--color-blue)' : 'var(--text-secondary)',
                }}
              >
                <span className="text-lg">{item.icon}</span>
                {!collapsed && <span className="text-sm font-medium">{item.label}</span>}
              </button>
            ))}
          </div>
        ))}
      </nav>

      {/* Settings */}
      <div className="border-t py-2" style={{ borderColor: 'var(--border-default)' }}>
        <button
          onClick={() => onNavigate('settings')}
          className="w-full flex items-center gap-3 px-4 py-2 transition-colors"
          style={{
            background: currentView === 'settings' ? 'var(--bg-hover)' : 'transparent',
            color: currentView === 'settings' ? 'var(--color-blue)' : 'var(--text-secondary)',
          }}
        >
          <span className="text-lg">⚙️</span>
          {!collapsed && <span className="text-sm font-medium">Settings</span>}
        </button>
      </div>

      {/* Collapse Toggle */}
      <button
        onClick={onToggleCollapse}
        className="h-10 border-t flex items-center justify-center transition-colors"
        style={{ borderColor: 'var(--border-default)', color: 'var(--text-tertiary)' }}
      >
        <span className={`transition-transform ${collapsed ? 'rotate-180' : ''}`}>
          {collapsed ? '→' : '←'}
        </span>
      </button>
    </div>
  );
}
