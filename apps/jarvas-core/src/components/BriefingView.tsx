export default function BriefingView() {
  const currentTime = new Date();
  const greeting = currentTime.getHours() < 12 ? 'Good Morning' : currentTime.getHours() < 18 ? 'Good Afternoon' : 'Good Evening';

  return (
    <div className="w-full h-full overflow-y-auto p-8" style={{ background: 'var(--bg-main)' }}>
      <div className="max-w-6xl mx-auto">
        <div className="mb-8">
          <div className="flex items-center gap-4 mb-2">
            <div className="relative">
              <div className="absolute inset-0 bg-cyan-500/20 rounded-2xl blur-2xl animate-pulse" />
              <div className="relative w-16 h-16 rounded-2xl bg-gradient-to-br from-cyan-400/20 to-blue-600/20 border border-cyan-500/30 flex items-center justify-center">
                <div className="text-4xl">☀️</div>
              </div>
            </div>
            <div>
              <h1 className="text-3xl font-bold" style={{ color: 'var(--text-primary)' }}>{greeting}</h1>
              <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>
                {currentTime.toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
              </p>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          <div className="p-5 rounded-xl" style={{ background: 'var(--bg-card)', border: '1px solid var(--border-default)' }}>
            <div className="text-sm mb-1" style={{ color: 'var(--text-secondary)' }}>Knowledge Base</div>
            <div className="text-2xl font-bold" style={{ color: 'var(--text-primary)' }}>0 entities</div>
          </div>
          <div className="p-5 rounded-xl" style={{ background: 'var(--bg-card)', border: '1px solid var(--border-default)' }}>
            <div className="text-sm mb-1" style={{ color: 'var(--text-secondary)' }}>Business Rules</div>
            <div className="text-2xl font-bold" style={{ color: 'var(--text-primary)' }}>0 rules</div>
          </div>
          <div className="p-5 rounded-xl" style={{ background: 'var(--bg-card)', border: '1px solid var(--border-default)' }}>
            <div className="text-sm mb-1" style={{ color: 'var(--text-secondary)' }}>Status Machines</div>
            <div className="text-2xl font-bold" style={{ color: 'var(--text-primary)' }}>0 defined</div>
          </div>
          <div className="p-5 rounded-xl" style={{ background: 'var(--bg-card)', border: '1px solid var(--border-default)' }}>
            <div className="text-sm mb-1" style={{ color: 'var(--text-secondary)' }}>User Roles</div>
            <div className="text-2xl font-bold" style={{ color: 'var(--text-primary)' }}>0 roles</div>
          </div>
        </div>

        <div className="p-6 rounded-xl mb-6" style={{ background: 'var(--bg-card)', border: '1px solid var(--border-default)' }}>
          <h2 className="text-lg font-semibold mb-4" style={{ color: 'var(--text-primary)' }}>
            ⚡ Quick Actions
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <button className="p-4 rounded-lg text-left transition-colors" style={{ background: 'var(--bg-hover)' }}>
              <div className="text-lg mb-1">📚</div>
              <div className="text-sm font-medium" style={{ color: 'var(--text-primary)' }}>Explore Knowledge</div>
              <div className="text-xs" style={{ color: 'var(--text-secondary)' }}>View business model</div>
            </button>
            <button className="p-4 rounded-lg text-left transition-colors" style={{ background: 'var(--bg-hover)' }}>
              <div className="text-lg mb-1">⌨️</div>
              <div className="text-sm font-medium" style={{ color: 'var(--text-primary)' }}>Ask JARVIS</div>
              <div className="text-xs" style={{ color: 'var(--text-secondary)' }}>Chat with AI</div>
            </button>
            <button className="p-4 rounded-lg text-left transition-colors" style={{ background: 'var(--bg-hover)' }}>
              <div className="text-lg mb-1">⚖️</div>
              <div className="text-sm font-medium" style={{ color: 'var(--text-primary)' }}>Check Compliance</div>
              <div className="text-xs" style={{ color: 'var(--text-secondary)' }}>View rules</div>
            </button>
          </div>
        </div>

        <div className="p-6 rounded-xl" style={{ background: 'var(--bg-card)', border: '1px solid var(--border-default)' }}>
          <h2 className="text-lg font-semibold mb-4" style={{ color: 'var(--text-primary)' }}>
            🏥 System Status
          </h2>
          <div className="space-y-3">
            <div className="flex items-center justify-between p-3 rounded-lg" style={{ background: 'var(--bg-hover)' }}>
              <div className="flex items-center gap-3">
                <span className="text-lg">📚</span>
                <span className="text-sm" style={{ color: 'var(--text-primary)' }}>Knowledge Engine</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-2 h-2 rounded-full" style={{ background: 'var(--color-green)' }} />
                <span className="text-xs font-medium" style={{ color: 'var(--color-green)' }}>Ready</span>
              </div>
            </div>
            <div className="flex items-center justify-between p-3 rounded-lg" style={{ background: 'var(--bg-hover)' }}>
              <div className="flex items-center gap-3">
                <span className="text-lg">🧠</span>
                <span className="text-sm" style={{ color: 'var(--text-primary)' }}>Memory System</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-2 h-2 rounded-full" style={{ background: 'var(--color-green)' }} />
                <span className="text-xs font-medium" style={{ color: 'var(--color-green)' }}>Ready</span>
              </div>
            </div>
            <div className="flex items-center justify-between p-3 rounded-lg" style={{ background: 'var(--bg-hover)' }}>
              <div className="flex items-center gap-3">
                <span className="text-lg">⌨️</span>
                <span className="text-sm" style={{ color: 'var(--text-primary)' }}>Command Interface</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-2 h-2 rounded-full" style={{ background: 'var(--color-green)' }} />
                <span className="text-xs font-medium" style={{ color: 'var(--color-green)' }}>Ready</span>
              </div>
            </div>
            <div className="flex items-center justify-between p-3 rounded-lg" style={{ background: 'var(--bg-hover)' }}>
              <div className="flex items-center gap-3">
                <span className="text-lg">⚖️</span>
                <span className="text-sm" style={{ color: 'var(--text-primary)' }}>Compliance Engine</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-2 h-2 rounded-full" style={{ background: 'var(--color-green)' }} />
                <span className="text-xs font-medium" style={{ color: 'var(--color-green)' }}>Ready</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
