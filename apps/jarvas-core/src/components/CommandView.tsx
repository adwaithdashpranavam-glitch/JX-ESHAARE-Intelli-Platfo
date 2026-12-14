import { useState, useRef, useEffect } from 'react';
import { openRouter } from '../services/openrouter';
import type { ChatMessage as OpenRouterChatMessage } from '../services/openrouter';
import type { ChatMessage } from '../types';
import { detectDurableFacts, autoStoreFacts } from '../memory';

export default function CommandView() {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim()) return;

    const userMsg: ChatMessage = { 
      id: `msg-${Date.now()}`, 
      role: 'user', 
      content: input.trim(), 
      timestamp: new Date().toISOString() 
    };
    setMessages(prev => [...prev, userMsg]);
    const userInput = input.trim();
    setInput('');
    setIsTyping(true);

    // Detect and store facts
    const facts = detectDurableFacts(userInput);
    if (facts.length > 0) autoStoreFacts(facts);

    // Check if OpenRouter is configured
    if (!openRouter.isConfigured()) {
      const jarvisMsg: ChatMessage = { 
        id: `msg-${Date.now() + 1}`, 
        role: 'jarvis', 
        content: `⚠️ **OpenRouter API not configured**\n\nTo enable AI responses, please:\n1. Go to Settings (gear icon in sidebar)\n2. Enter your OpenRouter API key\n3. Get your key at: https://openrouter.ai/settings/keys\n\nOnce configured, I'll be able to provide intelligent responses using GPT-5.3-Codex.`, 
        timestamp: new Date().toISOString() 
      };
      setMessages(prev => [...prev, jarvisMsg]);
      setIsTyping(false);
      return;
    }

    try {
      // Build message history for context with resource awareness
      const chatMessages: OpenRouterChatMessage[] = [
        {
          role: 'system',
          content: `You are JARVIS, an advanced AI operating system assistant. You help users manage their business operations, including leads, cases, clients, and workflows. Be helpful, concise, and professional. When appropriate, suggest actions the user can take.

IMPORTANT: You have access to stored resources in memory:

**OpenRouter Free Models:**
- fish-audio/s2.1-pro-free:free (Audio/Speech synthesis)
- cohere/north-mini-code:free (Code generation)
- dots-studio/dots-3-note-preview:free (Note/document processing)

**Decision Models:**
- typesafe/jev-1.13: Structured decision model for routing, classification, and agent guardrails
  - Pricing: $0.042/M input, Free output
  - Latency: 0.14s (P50)
  - Use Cases: Agent guardrails, support routing, lead qualification
  - Perfect for: Fast, structured decisions where predictability matters more than creativity

**Qwen Models (90 available from Alibaba Cloud):**
- Latest: Qwen3.8 series (Max Prime, Omni Flash, Max, Flash, 27B, 2.4T A95B)
  - Qwen3.8 Max Prime: $4/M input, $12/M output, 1M context (flagship)
  - Qwen3.8 Omni Flash: $0.15/M input, $0.47/M output, 1M context (audio-video agentic)
  - Qwen3.8 Flash: $0.15/M input, $0.47/M output, 1M context (multimodal reasoning)
  - Qwen3.8 27B: $0.04/M input, $1.35/M output, 1M context (budget-friendly)
- Coding: Qwen3 Coder series (Plus, Flash, 480B A35B, 30B, Next)
  - Qwen3 Coder 480B: $0.22/M input, $1.80/M output (best for coding agents)
  - Qwen3 Coder Flash: $0.195/M input, $0.975/M output (fast & cheap)
- Vision: Qwen3 VL and Qwen2.5 VL series (8B to 235B)
- Audio: Qwen3 ASR (speech recognition), Qwen-Audio-3.0-TTS (text-to-speech)
- Image Generation: Qwen Image 3 Pro ($0.04/image), Qwen Image 3 ($0.03/image)
- Embeddings: Qwen3 Embedding series (0.6B, 4B, 8B) for RAG and retrieval
- Rerankers: Qwen3 Reranker series for relevance scoring
- Context: Up to 1.05M tokens (Qwen3.8 2.4T A95B)
- Pricing: From $0.04/M input (budget) to $4/M input (premium)
- Features: Multimodal (text/image/video/audio), 100+ languages, agentic capabilities

**GitHub OpenAI SDKs:**
- Python: openai/openai-python (Official)
- .NET: betalgo/openai
- Swift: MacPaw/OpenAI
- Azure: Azure-Samples/openai
- Java: TheoKanning/openai-java
- JEV: feder-cr/jev

When users ask about available models, SDKs, or resources, reference these stored resources. You can access detailed information from /topics/openrouter-free-models.md, /topics/typesafe-jev-1.13.md, /topics/qwen-models.md, and /topics/github-openai-resources.md in memory.`
        },
        ...messages.map(m => ({
          role: m.role === 'user' ? 'user' as const : 'assistant' as const,
          content: m.content
        })),
        {
          role: 'user' as const,
          content: userInput
        }
      ];

      // Call OpenRouter API
      const response = await openRouter.chat(chatMessages, {
        max_tokens: 1000,
        temperature: 0.7,
      });

      const jarvisMsg: ChatMessage = { 
        id: `msg-${Date.now() + 1}`, 
        role: 'jarvis', 
        content: response, 
        timestamp: new Date().toISOString() 
      };
      setMessages(prev => [...prev, jarvisMsg]);
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error occurred';
      const jarvisMsg: ChatMessage = { 
        id: `msg-${Date.now() + 1}`, 
        role: 'jarvis', 
        content: `❌ **Error**: ${errorMessage}\n\nPlease check your API key and try again.`, 
        timestamp: new Date().toISOString() 
      };
      setMessages(prev => [...prev, jarvisMsg]);
    } finally {
      setIsTyping(false);
    }
  };

  if (messages.length === 0) {
    return (
      <div className="w-full h-full flex flex-col">
        <div className="flex-1 flex items-center justify-center p-8">
          <div className="max-w-2xl w-full">
            {/* Header */}
            <div className="text-center mb-8">
              <div className="relative inline-block mb-6">
                <div className="absolute inset-0 bg-cyan-500/20 rounded-full blur-3xl animate-pulse" />
                <div className="relative w-20 h-20 rounded-full bg-gradient-to-br from-cyan-400/20 to-blue-600/20 border border-cyan-500/30 flex items-center justify-center">
                  <div className="w-14 h-14 rounded-full bg-gradient-to-br from-cyan-400/30 to-blue-600/30 border border-cyan-400/40 flex items-center justify-center">
                    <div className="w-10 h-10 rounded-full bg-gradient-to-br from-cyan-400 to-blue-600 flex items-center justify-center text-2xl shadow-lg shadow-cyan-500/50">
                      ⌨️
                    </div>
                  </div>
                </div>
              </div>
              <h2 className="text-3xl font-bold mb-3" style={{ color: 'var(--text-primary)' }}>Command Mode</h2>
              <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>Powered by GPT-5.3-Codex via OpenRouter</p>
            </div>

            {/* Quick Commands */}
            <div className="rounded-2xl p-6" style={{ background: 'var(--bg-card)', border: '1px solid var(--border-default)' }}>
              <h3 className="text-sm font-semibold mb-4 flex items-center gap-2" style={{ color: 'var(--text-primary)' }}>
                <span>💡</span> Try these commands
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {[
                  { cmd: 'What do you know?', icon: '📚', desc: 'Overview of knowledge' },
                  { cmd: 'Show entities', icon: '🗄️', desc: 'Database schema' },
                  { cmd: 'Show rules', icon: '⚖️', desc: 'Business rules' },
                  { cmd: 'Show status machines', icon: '🔄', desc: 'State transitions' },
                  { cmd: 'Show roles', icon: '👥', desc: 'Permission matrix' },
                  { cmd: 'Show checklist', icon: '📋', desc: 'Document templates' },
                ].map(item => (
                  <button
                    key={item.cmd}
                    onClick={() => { setInput(item.cmd); inputRef.current?.focus(); }}
                    className="flex items-center gap-3 p-3 rounded-lg transition-all group text-left"
                    style={{ background: 'var(--bg-hover)', border: '1px solid var(--border-default)' }}
                  >
                    <div className="text-xl group-hover:scale-110 transition-transform">{item.icon}</div>
                    <div className="flex-1 min-w-0">
                      <div className="text-xs font-medium truncate" style={{ color: 'var(--text-primary)' }}>{item.cmd}</div>
                      <div className="text-[10px] truncate" style={{ color: 'var(--text-secondary)' }}>{item.desc}</div>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Input Area */}
        <div className="border-t p-4" style={{ borderColor: 'var(--border-default)' }}>
          <form onSubmit={handleSubmit} className="max-w-4xl mx-auto flex gap-3">
            <input
              ref={inputRef}
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask JARVIS anything..."
              className="flex-1 rounded-xl px-5 py-3.5 text-sm focus:outline-none focus:border-cyan-500/50 transition-all"
              style={{ 
                background: 'var(--bg-hover)', 
                border: '1px solid var(--border-default)',
                color: 'var(--text-primary)',
              }}
              autoFocus
            />
            <button
              type="submit"
              disabled={!input.trim()}
              className="px-6 py-3.5 rounded-xl text-sm font-semibold text-white transition-all disabled:opacity-50 disabled:cursor-not-allowed"
              style={{ background: 'linear-gradient(135deg, #06b6d4, #3b82f6)' }}
            >
              Send
            </button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full h-full flex flex-col">
      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-6">
        <div className="max-w-4xl mx-auto space-y-4">
          {messages.map(msg => (
            <div
              key={msg.id}
              className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              <div
                className={`max-w-2xl rounded-2xl px-5 py-4 ${
                  msg.role === 'user'
                    ? ''
                    : ''
                }`}
                style={{
                  background: msg.role === 'user' 
                    ? 'linear-gradient(135deg, rgba(6, 182, 212, 0.2), rgba(59, 130, 246, 0.2))'
                    : 'var(--bg-card)',
                  border: msg.role === 'user'
                    ? '1px solid rgba(6, 182, 212, 0.3)'
                    : '1px solid var(--border-default)',
                }}
              >
                <div className="flex items-start gap-3">
                  <div className="text-lg shrink-0">
                    {msg.role === 'user' ? '👤' : '🤖'}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="text-xs mb-1" style={{ color: 'var(--text-secondary)' }}>
                      {msg.role === 'user' ? 'You' : 'JARVIS'}
                    </div>
                    <div className="text-sm whitespace-pre-wrap" style={{ color: 'var(--text-primary)' }}>
                      {msg.content}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          ))}
          {isTyping && (
            <div className="flex justify-start">
              <div className="rounded-2xl px-5 py-4" style={{ background: 'var(--bg-card)', border: '1px solid var(--border-default)' }}>
                <div className="flex items-center gap-2">
                  <div className="flex gap-1">
                    <div className="w-2 h-2 rounded-full animate-bounce" style={{ background: 'var(--color-cyan)', animationDelay: '0ms' }} />
                    <div className="w-2 h-2 rounded-full animate-bounce" style={{ background: 'var(--color-cyan)', animationDelay: '150ms' }} />
                    <div className="w-2 h-2 rounded-full animate-bounce" style={{ background: 'var(--color-cyan)', animationDelay: '300ms' }} />
                  </div>
                  <span className="text-xs" style={{ color: 'var(--text-secondary)' }}>JARVIS is thinking...</span>
                </div>
              </div>
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>
      </div>

      {/* Input Area */}
      <div className="border-t p-4" style={{ borderColor: 'var(--border-default)' }}>
        <form onSubmit={handleSubmit} className="max-w-4xl mx-auto flex gap-3">
          <input
            ref={inputRef}
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask JARVIS anything..."
            disabled={isTyping}
            className="flex-1 rounded-xl px-5 py-3.5 text-sm focus:outline-none focus:border-cyan-500/50 transition-all disabled:opacity-50"
            style={{ 
              background: 'var(--bg-hover)', 
              border: '1px solid var(--border-default)',
              color: 'var(--text-primary)',
            }}
            autoFocus
          />
          <button
            type="submit"
            disabled={!input.trim() || isTyping}
            className="px-6 py-3.5 rounded-xl text-sm font-semibold text-white transition-all disabled:opacity-50 disabled:cursor-not-allowed"
            style={{ background: 'linear-gradient(135deg, #06b6d4, #3b82f6)' }}
          >
            {isTyping ? '...' : 'Send'}
          </button>
        </form>
      </div>
    </div>
  );
}
