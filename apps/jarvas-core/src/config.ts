// Configuration loader for JARVIS
// Supports environment variables and runtime configuration

export interface JarvisConfig {
  openrouter: {
    apiKey: string;
    model: string;
    maxTokens: number;
    temperature: number;
  };
}

class ConfigManager {
  private config: JarvisConfig | null = null;

  constructor() {
    this.loadConfig();
  }

  private loadConfig(): void {
    // Try to load from environment variables (Vite exposes VITE_ prefixed vars)
    const apiKey = import.meta.env.VITE_OPENROUTER_API_KEY || '';
    const model = import.meta.env.VITE_OPENROUTER_MODEL || 'openai/gpt-5.3-codex';
    const maxTokens = parseInt(import.meta.env.VITE_OPENROUTER_MAX_TOKENS || '1000', 10);
    const temperature = parseFloat(import.meta.env.VITE_OPENROUTER_TEMPERATURE || '0.7');

    // Fallback to localStorage if env vars not set
    const storedKey = localStorage.getItem('openrouter_api_key') || '';

    this.config = {
      openrouter: {
        apiKey: apiKey || storedKey,
        model,
        maxTokens,
        temperature,
      },
    };
  }

  getConfig(): JarvisConfig {
    if (!this.config) {
      this.loadConfig();
    }
    return this.config!;
  }

  updateApiKey(key: string): void {
    if (this.config) {
      this.config.openrouter.apiKey = key;
      localStorage.setItem('openrouter_api_key', key);
    }
  }

  getApiKey(): string {
    return this.getConfig().openrouter.apiKey;
  }

  isConfigured(): boolean {
    const key = this.getApiKey();
    return key.length > 0 && key.startsWith('sk-');
  }

  reload(): void {
    this.loadConfig();
  }
}

export const config = new ConfigManager();
