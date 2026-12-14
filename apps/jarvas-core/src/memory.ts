// JARVIS Memory System - Persistent storage for durable facts
// Uses localStorage for persistence across sessions

import type { MemoryFile } from './types';

const STORAGE_KEY = 'jarvis_memory';

// Load memory from localStorage
function loadMemory(): Map<string, MemoryFile> {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored) {
      const parsed = JSON.parse(stored);
      return new Map(Object.entries(parsed));
    }
  } catch (error) {
    console.error('Failed to load memory:', error);
  }
  return new Map();
}

// Save memory to localStorage
function saveMemory(memory: Map<string, MemoryFile>): void {
  try {
    const obj = Object.fromEntries(memory);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(obj));
  } catch (error) {
    console.error('Failed to save memory:', error);
  }
}

// In-memory storage
const memoryStorage: Map<string, MemoryFile> = loadMemory();

// Classify content into appropriate file category
export function classifyMemory(content: string): { category: MemoryFile['category']; name?: string } {
  const lowerContent = content.toLowerCase();
  
  // Check for person names
  const personPatterns = [
    /\b(my|the)\s+(friend|colleague|manager|client|partner|spouse|wife|husband|brother|sister|mom|dad|mother|father)\b/i,
    /\b(introduced me to|met with|working with|collaborating with)\s+([A-Z][a-z]+)/i
  ];
  
  for (const pattern of personPatterns) {
    const match = lowerContent.match(pattern);
    if (match) {
      const name = match[2] || match[1];
      return { category: 'people', name: name.toLowerCase().replace(/\s+/g, '-') };
    }
  }
  
  // Check for projects/areas
  const projectPatterns = [
    /\b(project|website|app|startup|business|company|product)\b.*?(\b\w+\b)/i,
    /\b(working on|building|developing|creating)\s+(.+?)(?:\.|$)/i
  ];
  
  for (const pattern of projectPatterns) {
    const match = lowerContent.match(pattern);
    if (match) {
      const name = match[2] || match[1];
      return { category: 'area', name: name.toLowerCase().replace(/\s+/g, '-') };
    }
  }
  
  // Check for preferences/topics
  const topicPatterns = [
    /\b(prefer|like|love|enjoy|favorite|always|never)\b/i,
    /\b(style|format|tone|language|framework|tool)\b/i
  ];
  
  for (const pattern of topicPatterns) {
    if (lowerContent.match(pattern)) {
      return { category: 'topic', name: 'general' };
    }
  }
  
  // Default to preferences
  return { category: 'preferences' };
}

// Get memory snapshot (listing of all files)
export function getMemorySnapshot(): { files: MemoryFile[]; profile?: MemoryFile; preferences?: MemoryFile } {
  const files = Array.from(memoryStorage.values());
  const profile = memoryStorage.get('/profile.md');
  const preferences = memoryStorage.get('/preferences.md');
  
  return { files, profile, preferences };
}

// Read a specific memory file
export function memoryRead(path: string): MemoryFile | null {
  return memoryStorage.get(path) || null;
}

// Write a new memory file
export function memoryWrite(path: string, content: string): MemoryFile {
  const category = path.includes('/areas/') ? 'area' :
                   path.includes('/topics/') ? 'topic' :
                   path.includes('/people/') ? 'people' :
                   path.includes('/profile') ? 'profile' :
                   'preferences';
  
  const file: MemoryFile = {
    path,
    content,
    version: 1,
    lastModified: new Date().toISOString(),
    category
  };
  
  memoryStorage.set(path, file);
  saveMemory(memoryStorage);
  return file;
}

// Edit existing memory file (string replacement)
export function memoryStrReplace(path: string, oldStr: string, newStr: string, ifVersion?: number): MemoryFile | null {
  const file = memoryStorage.get(path);
  if (!file) return null;
  
  // Version check for concurrency control
  if (ifVersion !== undefined && file.version !== ifVersion) {
    throw new Error(`Version mismatch: expected ${ifVersion}, got ${file.version}`);
  }
  
  if (!file.content.includes(oldStr)) {
    throw new Error(`String not found in file: ${oldStr}`);
  }
  
  const updated: MemoryFile = {
    ...file,
    content: file.content.replace(oldStr, newStr),
    version: file.version + 1,
    lastModified: new Date().toISOString()
  };
  
  memoryStorage.set(path, updated);
  saveMemory(memoryStorage);
  return updated;
}

// Delete a memory file
export function memoryDelete(path: string): boolean {
  const deleted = memoryStorage.delete(path);
  if (deleted) {
    saveMemory(memoryStorage);
  }
  return deleted;
}

// Detect durable facts from user input
export function detectDurableFacts(input: string): Array<{ fact: string; category: string }> {
  const facts: Array<{ fact: string; category: string }> = [];
  const lower = input.toLowerCase();
  
  // Name patterns
  const nameMatch = input.match(/\b(my|the)\s+(friend|colleague|manager|client)\s+(?:is\s+|named\s+)?([A-Z][a-z]+(?:\s+[A-Z][a-z]+)?)/i);
  if (nameMatch) {
    facts.push({ fact: input, category: 'people' });
  }
  
  // Preference patterns
  if (/\b(prefer|like|love|favorite)\b/i.test(lower)) {
    facts.push({ fact: input, category: 'preferences' });
  }
  
  // Project patterns
  if (/\b(working on|building|developing)\b/i.test(lower)) {
    facts.push({ fact: input, category: 'area' });
  }
  
  return facts;
}

// Auto-store detected facts
export function autoStoreFacts(facts: Array<{ fact: string; category: string }>): void {
  facts.forEach(({ fact, category }) => {
    const path = `/${category}s/${Date.now()}.md`;
    memoryWrite(path, fact);
  });
}

// Get memory context for AI prompts
export function getMemoryContext(): string {
  const snapshot = getMemorySnapshot();
  if (snapshot.files.length === 0) {
    return 'No memory files available.';
  }
  
  let context = 'Available memory files:\n\n';
  snapshot.files.forEach(file => {
    context += `## ${file.path}\n`;
    context += `Category: ${file.category}\n`;
    context += `Last modified: ${file.lastModified}\n`;
    context += `Content: ${file.content}\n\n`;
  });
  
  return context;
}
