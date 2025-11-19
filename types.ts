export interface DataRecord {
  id: string;
  question: string;
  questionType: string;
  answer: string;
  responder: string;
  asker: string;
  reference: string;
  duration: string;
  timestamp: Date;
  verified: boolean;
}

// FIX: Add ChatMessage type for use in Chatbot.tsx.
export interface ChatMessage {
  role: 'user' | 'model';
  text: string;
}