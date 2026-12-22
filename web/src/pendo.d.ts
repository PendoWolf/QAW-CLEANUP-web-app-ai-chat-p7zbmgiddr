// Types for the Pendo agent (window.pendo). It's optional because the app may run without Pendo loaded.
type PendoAgentEventType = "prompt" | "agent_response" | "user_reaction";

interface PendoAgentMetadata {
  agentId: string;
  conversationId: string;
  messageId: string;
  content: string;
  modelUsed?: string;
  suggestedPrompt?: boolean;
  toolsUsed?: string[];
  fileUploaded?: boolean;
}

interface Window {
  pendo?: {
    trackAgent: (eventType: PendoAgentEventType, metadata: PendoAgentMetadata) => void;
  };
}
