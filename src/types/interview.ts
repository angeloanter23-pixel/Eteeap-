export type QACategory = 'Behavioral' | 'Technical' | 'Leadership' | 'System Design' | 'Custom';

export interface QAItem {
  id: string;
  question: string;
  answer: string;
  category: QACategory;
  notes?: string;
  masteryCount: number;
  attempts: number;
  lastPracticedAt?: number;
  createdAt: number;
}

export type ChunkMode = 'word' | 'phrase';

export interface WordTile {
  id: string;
  text: string;
  displayText: string;
  isDistractor?: boolean;
  isHintLocked?: boolean;
}

export type CheckStatus = 'idle' | 'correct' | 'incorrect' | 'revealed';

export interface TokenDiff {
  index: number;
  placedText: string | null;
  expectedText: string;
  isMatch: boolean;
}

export interface SessionStats {
  completedInSession: number;
  correctFirstTry: number;
  currentStreak: number;
  bestStreak: number;
}
