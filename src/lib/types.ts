import type { ModelId } from "./models.ts";

export type Role = "user" | "assistant";

export interface ChatMessage {
  role: Role;
  content: string;
}

export interface Conversation {
  id: string;
  title: string;
  createdAt: number;
  updatedAt: number;
}

export interface Message extends ChatMessage {
  id: string;
  conversationId: string;
  usedMemories: string[];
  /** Names of files attached to this message, for display. */
  attachments?: string[];
  createdAt: number;
}

export interface Memory {
  id: string;
  fact: string;
  createdAt: number;
}

export type Tone = "warm" | "balanced" | "concise";

export interface AssistantSettings {
  assistantName: string;
  tone: Tone;
  model: ModelId;
}

export interface ToolCall {
  id: string;
  name: string;
  arguments: Record<string, unknown>;
}
