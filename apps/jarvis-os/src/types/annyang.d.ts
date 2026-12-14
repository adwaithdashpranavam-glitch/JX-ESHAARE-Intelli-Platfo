declare module 'annyang' {
  export type CommandMap = Record<string, (...args: string[]) => void>;

  export interface AnnyangStatic {
    addCommands(commands: CommandMap): void;
    removeCommands(commandsToRemove?: string | string[]): void;
    start(options?: { autoRestart?: boolean; continuous?: boolean; paused?: boolean }): void;
    abort(): void;
    pause(): void;
    resume(): void;
    isListening(): boolean;
    setLanguage(lang: string): void;
    addCallback(type: string, callback: (...args: any[]) => void, context?: any): void;
    removeCallback(type?: string, callback?: (...args: any[]) => void): void;
    trigger(sentences: string | string[]): void;
  }

  const annyang: AnnyangStatic | null;
  export default annyang;
}
