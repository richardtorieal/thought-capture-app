export type Classification = 'Urgent Task' | 'General Idea' | 'Reference/Note' | 'Question' | 'Pending';

export interface Thought {
  id: string;
  text: string;
  timestamp: number;
  classification: Classification;
  confidence?: number;
}
