export interface ChatEvent {
  type: string;
  text?: string;
  name?: string;
  conversationId?: string;
  messageId?: string;
  usedMemories?: string[];
  message?: string;
  status?: number;
}

export function stoppedReply(text: string): string {
  return `${text}\n\n*Reply stopped early.*`;
}

export function isRateLimit(status?: number): boolean {
  return status === 429;
}
