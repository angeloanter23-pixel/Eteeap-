export type BonusType = 'TW' | 'DW' | 'TL' | 'DL' | 'ST' | null;

export type ScrabbleDifficulty = 'easy' | 'medium' | 'hard';

export type ScrabbleMode = 'pvb' | 'bvb';

export type ScrabbleGameStatus = 'TITLE_MENU' | 'PLAYING' | 'GAME_OVER';

export interface ScrabbleTile {
  id: string;
  letter: string; // 'A'-'Z' or '' for unassigned blank
  points: number; // 0 for blank
  isBlank: boolean;
}

export interface BoardCell {
  tile: ScrabbleTile | null;
  locked: boolean; // True once committed by a completed turn
  isLastBotMove?: boolean;
  isLastPlayerMove?: boolean;
}

export interface MoveWord {
  word: string;
  score: number;
}

export interface MoveEvaluation {
  valid: boolean;
  error?: string;
  words: MoveWord[];
  primaryWord: string;
  score: number;
  isBingo: boolean;
}

export interface ScrabbleMoveRecord {
  id: string;
  player: 'you' | 'bot';
  type: 'play' | 'pass' | 'exchange';
  word?: string;
  extraWords?: string[];
  score: number;
  exchangedCount?: number;
  isBingo?: boolean;
  timestamp: number;
}

export interface ScrabbleSavedState {
  status: ScrabbleGameStatus;
  mode?: ScrabbleMode;
  difficulty: ScrabbleDifficulty;
  botDifficultyA?: ScrabbleDifficulty;
  board: BoardCell[][];
  bag: ScrabbleTile[];
  playerRack: ScrabbleTile[];
  botRack: ScrabbleTile[];
  playerScore: number;
  botScore: number;
  turn: 'you' | 'bot';
  consecutivePasses: number;
  history: ScrabbleMoveRecord[];
  winner: 'you' | 'bot' | 'tie' | null;
  endReason: 'out' | 'passes' | 'resign' | null;
  playerPenalty: number;
  botPenalty: number;
  bonusAwarded: number;
}

export interface ScrabbleStats {
  gamesPlayed: number;
  wins: number;
  bestScore: number;
  bestWord: string;
  bestWordScore: number;
}
