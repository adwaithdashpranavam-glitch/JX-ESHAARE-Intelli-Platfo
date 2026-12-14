import { useState, useCallback } from 'react';
import type { ViewType } from './types';
import Navigation from './components/Navigation';
import BriefingView from './components/BriefingView';
import CommandView from './components/CommandView';
import CircuitBoardView from './components/CircuitBoardView';
import KnowledgeView from './components/KnowledgeView';
import MemoryView from './components/MemoryView';
import AgentsView from './components/AgentsView';
import WorkflowsView from './components/WorkflowsView';
import AuditView from './components/AuditView';
import ComplianceView from './components/ComplianceView';
import EshaareApp from './components/eshoare/EshaareApp';
import SettingsView from './components/SettingsView';

export default function App() {
  const [currentView, setCurrentView] = useState<ViewType>('briefing');
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

  const handleNavigate = useCallback((view: ViewType) => {
    setCurrentView(view);
  }, []);

  const renderView = () => {
    switch (currentView) {
      case 'briefing':
        return <BriefingView />;
      case 'command':
        return <CommandView />;
      case 'circuit':
        return <CircuitBoardView />;
      case 'knowledge':
        return <KnowledgeView />;
      case 'memory':
        return <MemoryView />;
      case 'agents':
        return <AgentsView />;
      case 'workflows':
        return <WorkflowsView />;
      case 'audit':
        return <AuditView />;
      case 'compliance':
        return <ComplianceView />;
      case 'eshoare':
        return <EshaareApp />;
      case 'settings':
        return <SettingsView />;
      default:
        return <BriefingView />;
    }
  };

  return (
    <div className="w-screen h-screen flex" style={{ background: 'var(--bg-main)' }}>
      <Navigation
        currentView={currentView}
        onNavigate={handleNavigate}
        collapsed={sidebarCollapsed}
        onToggleCollapse={() => setSidebarCollapsed(!sidebarCollapsed)}
      />
      <main className="flex-1 overflow-hidden">
        {renderView()}
      </main>
    </div>
  );
}
