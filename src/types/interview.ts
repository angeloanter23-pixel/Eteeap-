export type QACategory = 'Behavioral' | 'Technical' | 'Leadership' | 'System Design' | 'Custom';

export interface Project {
  id: string;
  name: string;
  createdAt: number;
  updatedAt: number;
}

export interface QAItem {
  id: string;
  projectId?: string;
  question: string;
  answer: string;
  category: QACategory;
  notes?: string;
  masteryCount: number;
  attempts: number;
  lastAccuracy?: number;
  totalAccuracySum?: number;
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

export type TokenMatchStatus = 'correct' | 'misplaced' | 'wrong';

export interface TokenDiff {
  index: number;
  placedText: string | null;
  expectedText: string;
  isMatch: boolean;
  matchStatus: TokenMatchStatus;
}

export interface SessionStats {
  completedInSession: number;
  correctFirstTry: number;
  currentStreak: number;
  bestStreak: number;
  totalChecks?: number;
  totalAccuracySum?: number;
}
