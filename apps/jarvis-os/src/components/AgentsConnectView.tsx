import React from 'react';
import { Bot, ExternalLink, RefreshCw } from 'lucide-react';

const AGENTS_URL = `${import.meta.env.BASE_URL}agents/`;

/**
 * JARVAS Agent Connect — integrated module view of the JARVAS core SPA
 * (circuit-board agent command center), embedded inside the JARVIS-OS master shell.
 */
export const AgentsConnectView: React.FC = () => {
  const [reloadKey, setReloadKey] = React.useState(0);

  return (
    <div className="flex flex-col h-full min-h-[70vh] rounded-2xl border border-[#DFD3C3] bg-white shadow-sm overflow-hidden">
      <div className="flex items-center justify-between gap-3 px-4 py-2.5 border-b border-[#DFD3C3] bg-[#FAF6F0]">
        <div className="flex items-center gap-2 min-w-0">
          <Bot className="w-4 h-4 text-[#8B5E34] shrink-0" />
          <span className="text-sm font-semibold text-[#2C221E] truncate">
            JARVAS Agent Connect
          </span>
          <span className="hidden sm:inline text-[11px] font-mono text-[#5C4D42]">
            · circuit-board agent command center
          </span>
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            onClick={() => setReloadKey((k) => k + 1)}
            className="p-1.5 rounded-lg border border-[#DFD3C3] bg-white text-[#5C4D42] hover:text-[#2C221E] hover:bg-[#F5EFE6] transition-colors"
            title="Reload module"
          >
            <RefreshCw className="w-3.5 h-3.5" />
          </button>
          <a
            href={AGENTS_URL}
            target="_blank"
            rel="noreferrer"
            className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium border border-[#DFD3C3] bg-white text-[#2C221E] hover:bg-[#F5EFE6] transition-colors"
            title="Open in full window"
          >
            <ExternalLink className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Open full</span>
          </a>
        </div>
      </div>
      <iframe
        key={reloadKey}
        src={AGENTS_URL}
        title="JARVAS Agent Connect"
        className="w-full flex-1 border-0"
        style={{ minHeight: '70vh' }}
        allow="clipboard-write"
      />
    </div>
  );
};
