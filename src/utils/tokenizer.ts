import { ChunkMode, QAItem, TokenDiff, WordTile } from '../types/interview';

const DISTRACTOR_POOL = [
  'however',
  'essentially',
  'always',
  'eventually',
  'previously',
  'actually',
  'because',
  'instead',
  'directly',
  'carefully',
  'typically',
  'already',
  'meanwhile',
  'therefore',
];

/**
 * Splits an answer into tokens based on the chosen granularity.
 * - 'word': splits on whitespace while preserving punctuation attached to words.
 * - 'phrase': groups 2-3 words together, breaking naturally at punctuation boundaries.
 */
export function tokenizeAnswer(answer: string, mode: ChunkMode): string[] {
  const cleaned = answer.trim().replace(/\s+/g, ' ');
  if (!cleaned) return [];

  const rawWords = cleaned.split(' ').filter(Boolean);
  if (mode === 'word' || rawWords.length <= 4) {
    return rawWords;
  }

  const phrases: string[] = [];
  let buffer: string[] = [];

  for (let i = 0; i < rawWords.length; i++) {
    const word = rawWords[i];
    buffer.push(word);

    const endsWithPause = /[,.;:!?]$/.test(word);
    const remaining = rawWords.length - 1 - i;

    if (endsWithPause || buffer.length >= 3 || (buffer.length === 2 && remaining === 2)) {
      phrases.push(buffer.join(' '));
      buffer = [];
    }
  }

  if (buffer.length > 0) {
    if (buffer.length === 1 && phrases.length > 0 && phrases[phrases.length - 1].split(' ').length < 3) {
      phrases[phrases.length - 1] = `${phrases[phrases.length - 1]} ${buffer[0]}`;
    } else {
      phrases.push(buffer.join(' '));
    }
  }

  return phrases;
}

export function normalizeToken(token: string): string {
  return token.trim().toLowerCase();
}

export function formatTileDisplay(token: string, hardMode: boolean): string {
  if (!hardMode) return token;
  return token.toLowerCase().replace(/[.,;:!?]+$/g, '');
}

/**
 * Fisher-Yates shuffle that guarantees the shuffled array differs from the
 * original token sequence when there are at least 2 distinct tokens.
 */
export function shuffleTiles<T extends { text: string }>(items: T[]): T[] {
  const arr = [...items];
  if (arr.length <= 1) return arr;

  const hasVariety = new Set(arr.map((t) => normalizeToken(t.text))).size > 1;
  let attempts = 0;

  do {
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    attempts++;
  } while (
    hasVariety &&
    attempts < 8 &&
    arr.every((item, idx) => normalizeToken(item.text) === normalizeToken(items[idx].text))
  );

  return arr;
}

export function buildScrambledBank(
  answer: string,
  options: {
    mode: ChunkMode;
    hardMode: boolean;
    includeDistractors: boolean;
  }
): { targetTokens: string[]; bankTiles: WordTile[] } {
  const targetTokens = tokenizeAnswer(answer, options.mode);

  const coreTiles: WordTile[] = targetTokens.map((token, idx) => ({
    id: `tile-${idx}-${Math.random().toString(36).slice(2, 7)}`,
    text: token,
    displayText: formatTileDisplay(token, options.hardMode),
    isDistractor: false,
  }));

  const extras: WordTile[] = [];
  if (options.includeDistractors && options.mode === 'word' && targetTokens.length >= 4) {
    const existing = new Set(targetTokens.map(normalizeToken));
    const candidates = DISTRACTOR_POOL.filter((w) => !existing.has(w));
    const shuffledCandidates = [...candidates].sort(() => Math.random() - 0.5).slice(0, 2);
    shuffledCandidates.forEach((word, idx) => {
      extras.push({
        id: `distractor-${idx}-${Math.random().toString(36).slice(2, 7)}`,
        text: word,
        displayText: word,
        isDistractor: true,
      });
    });
  }

  return {
    targetTokens,
    bankTiles: shuffleTiles([...coreTiles, ...extras]),
  };
}

export interface AnswerEvaluation {
  isCorrect: boolean;
  diffs: TokenDiff[];
  placedStatuses: Array<'correct' | 'misplaced' | 'wrong'>;
  matchedCount: number;
  misplacedCount: number;
  wrongCount: number;
  accuracyPercent: number;
}

export function evaluateAnswer(
  placedTiles: WordTile[],
  targetTokens: string[],
  hardMode: boolean
): AnswerEvaluation {
  const comparable = (raw: string) =>
    hardMode ? formatTileDisplay(raw, true) : raw.trim();

  const expectedList = targetTokens.map(comparable);
  const placedList = placedTiles.map((t) => comparable(t.text));

  // Pass 1: exact positional matches (Green)
  const placedStatuses: Array<'correct' | 'misplaced' | 'wrong'> = placedList.map(() => 'wrong');
  const remainingExpected = new Map<string, number>();

  for (let i = 0; i < expectedList.length; i++) {
    const exp = expectedList[i];
    if (i < placedList.length && placedList[i] === exp) {
      placedStatuses[i] = 'correct';
    } else {
      remainingExpected.set(exp, (remainingExpected.get(exp) ?? 0) + 1);
    }
  }

  // Pass 2: right word, wrong position (Blue)
  for (let i = 0; i < placedList.length; i++) {
    if (placedStatuses[i] === 'correct') continue;
    const p = placedList[i];
    const left = remainingExpected.get(p) ?? 0;
    if (left > 0) {
      placedStatuses[i] = 'misplaced';
      remainingExpected.set(p, left - 1);
    } else {
      placedStatuses[i] = 'wrong';
    }
  }

  const diffs: TokenDiff[] = targetTokens.map((expected, idx) => {
    const placed = placedTiles[idx];
    const matchStatus = placed ? placedStatuses[idx] : 'wrong';
    return {
      index: idx,
      placedText: placed ? placed.displayText : null,
      expectedText: hardMode ? formatTileDisplay(expected, true) : expected,
      isMatch: matchStatus === 'correct',
      matchStatus,
    };
  });

  const matchedCount = placedStatuses.filter((s) => s === 'correct').length;
  const misplacedCount = placedStatuses.filter((s) => s === 'misplaced').length;
  const wrongCount = placedStatuses.filter((s) => s === 'wrong').length;
  const lengthMismatch = placedTiles.length !== targetTokens.length;
  const isCorrect =
    !lengthMismatch && matchedCount === targetTokens.length && targetTokens.length > 0;

  // Accuracy level: exact spot = 1.0, right word wrong spot = 0.5, wrong/missing = 0
  const denom = Math.max(targetTokens.length, placedTiles.length, 1);
  const rawScore = (matchedCount + misplacedCount * 0.5) / denom;
  const accuracyPercent = isCorrect ? 100 : Math.min(99, Math.round(rawScore * 100));

  return {
    isCorrect,
    diffs,
    placedStatuses,
    matchedCount,
    misplacedCount,
    wrongCount,
    accuracyPercent,
  };
}

/**
 * Parses bulk text or extracted DOCX text containing Q&A pairs.
 * Supports:
 * 1) "Q: ... \n A: ...", "Q1: ...", "1. Q: ...", "Question: ... \n Answer: ..."
 * 2) Inline "Q: ... A: ..." on a single line
 * 3) Double-newline separated blocks where line 1 is Question and remaining lines are Answer.
 */
export function parseBulkQA(
  rawText: string,
  defaultCategory: QAItem['category'] = 'Custom'
): Array<Pick<QAItem, 'question' | 'answer' | 'category'>> {
  const normalized = rawText.replace(/\r\n?/g, '\n').trim();
  if (!normalized) return [];

  const qMarker = String.raw`(?:(?:\d+[.)]\s*)?(?:Q(?:uestion)?)\s*\d*\s*[:.\-：])`;
  const aMarker = String.raw`(?:A(?:nswer)?\s*\d*\s*[:.\-：])`;

  // 1. Explicit Q: / A: markers on separate lines (supports multi-paragraph answers)
  const multilinePattern = new RegExp(
    `(?:^|\\n)\\s*${qMarker}\\s*([\\s\\S]*?)\\n\\s*${aMarker}\\s*([\\s\\S]*?)(?=(?:\\n\\s*${qMarker})|$)`,
    'gi'
  );
  const multilineMatches = [...normalized.matchAll(multilinePattern)];

  if (multilineMatches.length > 0) {
    return multilineMatches
      .map((m) => ({
        question: m[1].trim().replace(/\s+/g, ' '),
        answer: m[2].trim().replace(/\s+/g, ' '),
        category: defaultCategory,
      }))
      .filter((item) => item.question.length > 0 && item.answer.length > 0);
  }

  // 2. Inline Q: ... A: ... markers on the same line
  const inlinePattern = new RegExp(
    `(?:^|\\n)\\s*${qMarker}\\s*([^\\n]+?)\\s+${aMarker}\\s*([^\\n]+)`,
    'gi'
  );
  const inlineMatches = [...normalized.matchAll(inlinePattern)];

  if (inlineMatches.length > 0) {
    return inlineMatches
      .map((m) => ({
        question: m[1].trim().replace(/\s+/g, ' '),
        answer: m[2].trim().replace(/\s+/g, ' '),
        category: defaultCategory,
      }))
      .filter((item) => item.question.length > 0 && item.answer.length > 0);
  }

  // 3. Fallback for plain pasted text: blank-line blocks without explicit markers
  const blocks = normalized.split(/\n\s*\n+/).map((b) => b.trim()).filter(Boolean);
  const parsed: Array<Pick<QAItem, 'question' | 'answer' | 'category'>> = [];

  for (const block of blocks) {
    const lines = block.split('\n').map((l) => l.trim()).filter(Boolean);
    if (lines.length >= 2) {
      parsed.push({
        question: lines[0].replace(new RegExp(`^${qMarker}\\s*`, 'i'), ''),
        answer: lines.slice(1).join(' ').replace(new RegExp(`^${aMarker}\\s*`, 'i'), ''),
        category: defaultCategory,
      });
    }
  }

  return parsed;
}
