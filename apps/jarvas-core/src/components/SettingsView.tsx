import { useState } from 'react';
import { openRouter } from '../services/openrouter';
import { config } from '../config';

export default function SettingsView() {
  const [apiKey, setApiKey] = useState(config.getApiKey() || '');
  const [showKey, setShowKey] = useState(false);
  const [saved, setSaved] = useState(false);
  const isEnvConfigured = !!import.meta.env.VITE_OPENROUTER_API_KEY;

  const handleSave = () => {
    if (apiKey.trim()) {
      config.updateApiKey(apiKey.trim());
      openRouter.setApiKey(apiKey.trim());
      setSaved(true);
      setTimeout(() => setSaved(false), 3000);
    }
  };

  const handleClear = () => {
    localStorage.removeItem('openrouter_api_key');
    setApiKey('');
    setSaved(false);
  };

  return (
    <div className="w-full h-full overflow-y-auto p-6" style={{ background: 'var(--bg-main)' }}>
      <div className="max-w-3xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center gap-3 mb-2">
            <div className="relative">
              <div className="absolute inset-0 bg-cyan-500/20 rounded-xl blur-xl" />
              <div className="relative w-12 h-12 rounded-xl bg-gradient-to-br from-cyan-400/20 to-blue-600/20 border border-cyan-500/30 flex items-center justify-center">
                <div className="text-2xl">⚙️</div>
              </div>
            </div>
            <div>
              <h2 className="text-2xl font-bold" style={{ color: 'var(--text-primary)' }}>Settings</h2>
              <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>Configure JARVIS AI Operating System</p>
            </div>
          </div>
        </div>

        {/* OpenRouter API Configuration */}
        <div className="rounded-2xl p-6 mb-6" style={{ background: 'var(--bg-card)', border: '1px solid var(--border-default)' }}>
          <div className="flex items-center gap-3 mb-4">
            <div className="text-2xl">🤖</div>
            <div>
              <h3 className="text-lg font-bold" style={{ color: 'var(--text-primary)' }}>OpenRouter API Configuration</h3>
              <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>Connect JARVIS to GPT-5.3-Codex for intelligent responses</p>
            </div>
          </div>

          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium mb-2" style={{ color: 'var(--text-primary)' }}>
                API Key
              </label>
              <div className="relative">
                <input
                  type={showKey ? 'text' : 'password'}
                  value={apiKey}
                  onChange={(e) => setApiKey(e.target.value)}
                  placeholder="sk-or-v1-..."
                  className="w-full rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-cyan-500/50 transition-all pr-20"
                  style={{ 
                    background: 'var(--bg-hover)', 
                    border: '1px solid var(--border-default)',
                    color: 'var(--text-primary)',
                  }}
                />
                <button
                  type="button"
                  onClick={() => setShowKey(!showKey)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-xs transition-colors"
                  style={{ color: 'var(--text-secondary)' }}
                >
                  {showKey ? 'Hide' : 'Show'}
                </button>
              </div>
              <p className="text-xs mt-2" style={{ color: 'var(--text-tertiary)' }}>
                Get your API key at{' '}
                <a
                  href="https://openrouter.ai/settings/keys"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="underline"
                  style={{ color: 'var(--color-cyan)' }}
                >
                  openrouter.ai/settings/keys
                </a>
              </p>
            </div>

            <div className="flex items-center gap-3">
              <button
                onClick={handleSave}
                disabled={!apiKey.trim()}
                className="px-6 py-2.5 rounded-xl text-sm font-semibold text-white transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                style={{ background: 'linear-gradient(135deg, #06b6d4, #3b82f6)' }}
              >
                Save API Key
              </button>
              {apiKey && (
                <button
                  onClick={handleClear}
                  className="px-6 py-2.5 rounded-xl text-sm font-medium transition-all"
                  style={{ 
                    background: 'var(--bg-hover)', 
                    border: '1px solid var(--border-default)',
                    color: 'var(--text-secondary)',
                  }}
                >
                  Clear
                </button>
              )}
              {saved && (
                <div className="flex items-center gap-2" style={{ color: 'var(--color-green)' }}>
                  <span className="text-sm">✓</span>
                  <span className="text-sm">Saved successfully</span>
                </div>
              )}
            </div>

            {/* Status */}
            <div className="flex items-center gap-2 p-3 rounded-xl" style={{ background: 'var(--bg-hover)' }}>
              <div className={`w-2 h-2 rounded-full ${openRouter.isConfigured() ? 'bg-emerald-400' : 'bg-amber-400'}`} />
              <span className="text-sm" style={{ color: 'var(--text-secondary)' }}>
                {openRouter.isConfigured() ? 'API Key configured - AI responses enabled' : 'API Key required - AI responses disabled'}
              </span>
            </div>

            {/* Environment Variable Configuration */}
            <div className="p-4 rounded-xl" style={{ background: 'linear-gradient(135deg, rgba(139, 92, 246, 0.05), rgba(59, 130, 246, 0.05))', border: '1px solid rgba(139, 92, 246, 0.2)' }}>
              <div className="flex items-center gap-2 mb-3">
                <span className="text-lg">🔐</span>
                <h4 className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>Environment Variable Configuration</h4>
              </div>
              <p className="text-xs mb-3" style={{ color: 'var(--text-secondary)' }}>
                For production deployment, set the API key as an environment variable:
              </p>
              <div className="rounded-lg p-3 font-mono text-xs" style={{ background: 'rgba(0, 0, 0, 0.3)' }}>
                <div className="mb-1" style={{ color: 'var(--text-tertiary)' }}># .env file or shell export</div>
                <div style={{ color: 'var(--color-cyan)' }}>export OPENROUTER_API_KEY=sk-or-v1-your-key-here</div>
              </div>
              <div className="mt-3 flex items-center gap-2">
                <div className={`w-2 h-2 rounded-full ${isEnvConfigured ? 'bg-emerald-400' : 'bg-slate-500'}`} />
                <span className="text-xs" style={{ color: 'var(--text-secondary)' }}>
                  {isEnvConfigured ? 'Environment variable detected' : 'Not set (using localStorage)'}
                </span>
              </div>
              <p className="text-xs mt-2" style={{ color: 'var(--text-tertiary)' }}>
                Environment variables take precedence over localStorage settings.
              </p>
            </div>
          </div>
        </div>

        {/* Model Information */}
        <div className="rounded-2xl p-6 mb-6" style={{ background: 'var(--bg-card)', border: '1px solid var(--border-default)' }}>
          <h3 className="text-sm font-semibold mb-4 flex items-center gap-2" style={{ color: 'var(--text-primary)' }}>
            <span>📊</span> Model Information
          </h3>
          <div className="space-y-3">
            <div className="flex items-center justify-between p-3 rounded-lg" style={{ background: 'var(--bg-hover)' }}>
              <span className="text-xs" style={{ color: 'var(--text-secondary)' }}>Model</span>
              <span className="text-xs font-mono" style={{ color: 'var(--text-primary)' }}>openai/gpt-5.3-codex</span>
            </div>
            <div className="flex items-center justify-between p-3 rounded-lg" style={{ background: 'var(--bg-hover)' }}>
              <span className="text-xs" style={{ color: 'var(--text-secondary)' }}>Provider</span>
              <span className="text-xs" style={{ color: 'var(--text-primary)' }}>OpenRouter</span>
            </div>
            <div className="flex items-center justify-between p-3 rounded-lg" style={{ background: 'var(--bg-hover)' }}>
              <span className="text-xs" style={{ color: 'var(--text-secondary)' }}>API Endpoint</span>
              <span className="text-xs font-mono" style={{ color: 'var(--text-primary)' }}>openrouter.ai/api/v1</span>
            </div>
            <div className="flex items-center justify-between p-3 rounded-lg" style={{ background: 'var(--bg-hover)' }}>
              <span className="text-xs" style={{ color: 'var(--text-secondary)' }}>Capabilities</span>
              <div className="flex gap-1">
                <span className="text-[9px] px-2 py-0.5 rounded" style={{ background: 'rgba(6, 182, 212, 0.1)', color: 'var(--color-cyan)' }}>Chat</span>
                <span className="text-[9px] px-2 py-0.5 rounded" style={{ background: 'rgba(6, 182, 212, 0.1)', color: 'var(--color-cyan)' }}>Streaming</span>
                <span className="text-[9px] px-2 py-0.5 rounded" style={{ background: 'rgba(6, 182, 212, 0.1)', color: 'var(--color-cyan)' }}>Tools</span>
              </div>
            </div>
          </div>
        </div>

        {/* About */}
        <div className="rounded-2xl p-6" style={{ background: 'var(--bg-card)', border: '1px solid var(--border-default)' }}>
          <h3 className="text-sm font-semibold mb-4 flex items-center gap-2" style={{ color: 'var(--text-primary)' }}>
            <span>💡</span> About JARVIS
          </h3>
          <div className="space-y-3 text-xs" style={{ color: 'var(--text-secondary)' }}>
            <p>
              JARVIS is an advanced AI operating system designed to help you manage business operations, 
              including leads, cases, clients, and workflows. Powered by GPT-5.3-Codex via OpenRouter.
            </p>
            <p>
              <strong style={{ color: 'var(--text-primary)' }}>Features:</strong>
            </p>
            <ul className="list-disc list-inside space-y-1 ml-2">
              <li>Intelligent command interface with AI responses</li>
              <li>Knowledge base management</li>
              <li>Persistent memory system</li>
              <li>Complete audit trail</li>
              <li>Business rules and compliance</li>
              <li>Case management integration</li>
            </ul>
            <p className="mt-4" style={{ color: 'var(--text-tertiary)' }}>
              Version 1.0.0 • Built with React, TypeScript, and Tailwind CSS
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
