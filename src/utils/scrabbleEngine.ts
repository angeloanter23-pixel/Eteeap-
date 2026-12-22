import {
  BoardCell,
  BonusType,
  MoveEvaluation,
  MoveWord,
  ScrabbleDifficulty,
  ScrabbleTile,
} from '../types/scrabble';

export const BOARD_SIZE = 15;
export const CENTER = 7;

export const LETTER_POINTS: Record<string, number> = {
  A: 1, B: 3, C: 3, D: 2, E: 1, F: 4, G: 2, H: 4, I: 1,
  J: 8, K: 5, L: 1, M: 3, N: 1, O: 1, P: 3, Q: 10, R: 1,
  S: 1, T: 1, U: 1, V: 4, W: 4, X: 8, Y: 4, Z: 10,
};

const TILE_DISTRIBUTION: Array<[string, number, number]> = [
  ['A', 9, 1], ['B', 2, 3], ['C', 2, 3], ['D', 4, 2], ['E', 12, 1],
  ['F', 2, 4], ['G', 3, 2], ['H', 2, 4], ['I', 9, 1], ['J', 1, 8],
  ['K', 1, 5], ['L', 4, 1], ['M', 2, 3], ['N', 6, 1], ['O', 8, 1],
  ['P', 2, 3], ['Q', 1, 10], ['R', 6, 1], ['S', 4, 1], ['T', 6, 1],
  ['U', 4, 1], ['V', 2, 4], ['W', 2, 4], ['X', 1, 8], ['Y', 2, 4],
  ['Z', 1, 10], ['', 2, 0],
];

// Official 15x15 Scrabble bonus square coordinates
const BONUS_ROWS: string[] = [
  'TW .. .. DL .. .. .. TW .. .. .. DL .. .. TW',
  '.. DW .. .. .. TL .. .. .. TL .. .. .. DW ..',
  '.. .. DW .. .. .. DL .. DL .. .. .. DW .. ..',
  'DL .. .. DW .. .. .. DL .. .. .. DW .. .. DL',
  '.. .. .. .. DW .. .. .. .. .. DW .. .. .. ..',
  '.. TL .. .. .. TL .. .. .. TL .. .. .. TL ..',
  '.. .. DL .. .. .. DL .. DL .. .. .. DL .. ..',
  'TW .. .. DL .. .. .. ST .. .. .. DL .. .. TW',
  '.. .. DL .. .. .. DL .. DL .. .. .. DL .. ..',
  '.. TL .. .. .. TL .. .. .. TL .. .. .. TL ..',
  '.. .. .. .. DW .. .. .. .. .. DW .. .. .. ..',
  'DL .. .. DW .. .. .. DL .. .. .. DW .. .. DL',
  '.. .. DW .. .. .. DL .. DL .. .. .. DW .. ..',
  '.. DW .. .. .. TL .. .. .. TL .. .. .. DW ..',
  'TW .. .. DL .. .. .. TW .. .. .. DL .. .. TW',
];

export const BOARD_BONUS: BonusType[][] = BONUS_ROWS.map((row) =>
  row.split(' ').map((token) => (token === '..' ? null : (token as BonusType)))
);

export function createEmptyBoard(): BoardCell[][] {
  return Array.from({ length: BOARD_SIZE }, () =>
    Array.from({ length: BOARD_SIZE }, () => ({
      tile: null,
      locked: false,
    }))
  );
}

export function createShuffledBag(): ScrabbleTile[] {
  const bag: ScrabbleTile[] = [];
  let seq = 0;
  for (const [letter, count, points] of TILE_DISTRIBUTION) {
    for (let i = 0; i < count; i++) {
      bag.push({
        id: `t-${letter || 'blank'}-${seq++}-${Math.random().toString(36).slice(2, 5)}`,
        letter,
        points,
        isBlank: letter === '',
      });
    }
  }
  return shuffleArray(bag);
}

export function shuffleArray<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export function drawTiles(
  bag: ScrabbleTile[],
  count: number
): { drawn: ScrabbleTile[]; remaining: ScrabbleTile[] } {
  const take = Math.max(0, Math.min(count, bag.length));
  return {
    drawn: bag.slice(0, take),
    remaining: bag.slice(take),
  };
}

export function getBoardIsEmpty(board: BoardCell[][]): boolean {
  for (let r = 0; r < BOARD_SIZE; r++) {
    for (let c = 0; c < BOARD_SIZE; c++) {
      if (board[r][c].locked && board[r][c].tile) {
        return false;
      }
    }
  }
  return true;
}

export function rackPointTotal(rack: ScrabbleTile[]): number {
  return rack.reduce((sum, tile) => sum + tile.points, 0);
}

// ---------------------------------------------------------------------------
// Offline English Dictionary + 26-bit mask index for instant Bot moves
// ---------------------------------------------------------------------------

export interface ScrabbleDictionary {
  wordSet: Set<string>;
  wordsByLen: Map<number, string[]>;
  masksByLen: Map<number, Uint32Array>;
  size: number;
}

let cachedDictPromise: Promise<ScrabbleDictionary> | null = null;

function computeWordMask(word: string): number {
  let mask = 0;
  for (let i = 0; i < word.length; i++) {
    mask |= 1 << (word.charCodeAt(i) - 65);
  }
  return mask;
}

export function loadScrabbleDictionary(): Promise<ScrabbleDictionary> {
  if (cachedDictPromise) return cachedDictPromise;

  cachedDictPromise = (async () => {
    const mod = await import('an-array-of-english-words');
    const rawList: string[] = Array.isArray(mod.default) ? mod.default : (mod as unknown as string[]);
    const wordSet = new Set<string>();
    const wordsByLen = new Map<number, string[]>();

    for (let i = 0; i < rawList.length; i++) {
      const w = rawList[i];
      const len = w.length;
      if (len < 2 || len > BOARD_SIZE) continue;
      if (!/^[a-zA-Z]+$/.test(w)) continue;
      const upper = w.toUpperCase();
      if (wordSet.has(upper)) continue;
      wordSet.add(upper);

      // Index words up to length 9 for super-fast mobile bot search
      if (len <= 9) {
        let bucket = wordsByLen.get(len);
        if (!bucket) {
          bucket = [];
          wordsByLen.set(len, bucket);
        }
        bucket.push(upper);
      }
    }

    const masksByLen = new Map<number, Uint32Array>();
    wordsByLen.forEach((list, len) => {
      const masks = new Uint32Array(list.length);
      for (let i = 0; i < list.length; i++) {
        masks[i] = computeWordMask(list[i]);
      }
      masksByLen.set(len, masks);
    });

    return {
      wordSet,
      wordsByLen,
      masksByLen,
      size: wordSet.size,
    };
  })().catch((err) => {
    cachedDictPromise = null;
    throw err;
  });

  return cachedDictPromise;
}

// ---------------------------------------------------------------------------
// Move Validation & Exact Scoring
// ---------------------------------------------------------------------------

export interface PlacedCoord {
  r: number;
  c: number;
  tile: ScrabbleTile;
}

function getPendingCoords(board: BoardCell[][]): PlacedCoord[] {
  const placed: PlacedCoord[] = [];
  for (let r = 0; r < BOARD_SIZE; r++) {
    for (let c = 0; c < BOARD_SIZE; c++) {
      const cell = board[r][c];
      if (cell.tile && !cell.locked) {
        placed.push({ r, c, tile: cell.tile });
      }
    }
  }
  return placed;
}

function getLineWord(
  board: BoardCell[][],
  r: number,
  c: number,
  dr: number,
  dc: number,
  pendingSet: Set<string>
): { word: string; score: number; cells: Array<{ r: number; c: number }> } {
  let startR = r;
  let startC = c;
  while (
    startR - dr >= 0 &&
    startC - dc >= 0 &&
    board[startR - dr][startC - dc].tile !== null
  ) {
    startR -= dr;
    startC -= dc;
  }

  let curR = startR;
  let curC = startC;
  let word = '';
  let letterSum = 0;
  let wordMult = 1;
  const cells: Array<{ r: number; c: number }> = [];

  while (curR < BOARD_SIZE && curC < BOARD_SIZE && board[curR][curC].tile !== null) {
    const cell = board[curR][curC];
    const tile = cell.tile!;
    const isNew = pendingSet.has(`${curR},${curC}`);
    const bonus = isNew ? BOARD_BONUS[curR][curC] : null;
    let pts = tile.points;

    if (bonus === 'DL') pts *= 2;
    else if (bonus === 'TL') pts *= 3;
    else if (bonus === 'DW' || bonus === 'ST') wordMult *= 2;
    else if (bonus === 'TW') wordMult *= 3;

    word += tile.letter;
    letterSum += pts;
    cells.push({ r: curR, c: curC });

    curR += dr;
    curC += dc;
  }

  return {
    word,
    score: letterSum * wordMult,
    cells,
  };
}

export function evaluateBoardMove(
  board: BoardCell[][],
  dictionary: ScrabbleDictionary | null
): MoveEvaluation {
  const placed = getPendingCoords(board);
  if (placed.length === 0) {
    return { valid: false, error: 'Place tiles on the board', words: [], primaryWord: '', score: 0, isBingo: false };
  }

  for (const p of placed) {
    if (!p.tile.letter) {
      return { valid: false, error: 'Choose a letter for blank tile', words: [], primaryWord: '', score: 0, isBingo: false };
    }
  }

  const isFirstMove = getBoardIsEmpty(board);
  const pendingSet = new Set(placed.map((p) => `${p.r},${p.c}`));

  if (isFirstMove && !pendingSet.has(`${CENTER},${CENTER}`)) {
    return { valid: false, error: 'First word must cover ★', words: [], primaryWord: '', score: 0, isBingo: false };
  }

  const sameRow = placed.every((p) => p.r === placed[0].r);
  const sameCol = placed.every((p) => p.c === placed[0].c);
  if (!sameRow && !sameCol) {
    return { valid: false, error: 'Place tiles in one straight line', words: [], primaryWord: '', score: 0, isBingo: false };
  }

  let isHorizontal = sameRow;
  if (placed.length === 1) {
    const { r, c } = placed[0];
    const hasHoriz =
      (c > 0 && board[r][c - 1].tile !== null) ||
      (c < BOARD_SIZE - 1 && board[r][c + 1].tile !== null);
    isHorizontal = hasHoriz;
  }

  // Ensure no gap between min and max pending tile
  if (placed.length > 1) {
    if (isHorizontal) {
      const r = placed[0].r;
      const minC = Math.min(...placed.map((p) => p.c));
      const maxC = Math.max(...placed.map((p) => p.c));
      for (let c = minC; c <= maxC; c++) {
        if (!board[r][c].tile) {
          return { valid: false, error: 'No gaps allowed in word', words: [], primaryWord: '', score: 0, isBingo: false };
        }
      }
    } else {
      const c = placed[0].c;
      const minR = Math.min(...placed.map((p) => p.r));
      const maxR = Math.max(...placed.map((p) => p.r));
      for (let r = minR; r <= maxR; r++) {
        if (!board[r][c].tile) {
          return { valid: false, error: 'No gaps allowed in word', words: [], primaryWord: '', score: 0, isBingo: false };
        }
      }
    }
  }

  // Ensure subsequent moves touch an existing locked tile
  if (!isFirstMove) {
    let touchesLocked = false;
    for (const { r, c } of placed) {
      const neighbors = [
        [r - 1, c],
        [r + 1, c],
        [r, c - 1],
        [r, c + 1],
      ];
      for (const [nr, nc] of neighbors) {
        if (nr >= 0 && nr < BOARD_SIZE && nc >= 0 && nc < BOARD_SIZE) {
          if (board[nr][nc].locked && board[nr][nc].tile) {
            touchesLocked = true;
            break;
          }
        }
      }
      if (touchesLocked) break;
    }
    if (!touchesLocked) {
      return { valid: false, error: 'Connect to an existing tile', words: [], primaryWord: '', score: 0, isBingo: false };
    }
  }

  // Extract main word + all cross-words
  const words: MoveWord[] = [];
  const mainDr = isHorizontal ? 0 : 1;
  const mainDc = isHorizontal ? 1 : 0;
  const main = getLineWord(board, placed[0].r, placed[0].c, mainDr, mainDc, pendingSet);
  if (main.word.length >= 2) {
    words.push({ word: main.word, score: main.score });
  }

  for (const p of placed) {
    const cross = getLineWord(board, p.r, p.c, mainDc, mainDr, pendingSet);
    if (cross.word.length >= 2) {
      words.push({ word: cross.word, score: cross.score });
    }
  }

  if (words.length === 0) {
    return { valid: false, error: 'Word must be at least 2 letters', words: [], primaryWord: '', score: 0, isBingo: false };
  }

  // Dictionary check
  if (dictionary) {
    const invalid = words.find((w) => !dictionary.wordSet.has(w.word));
    if (invalid) {
      return {
        valid: false,
        error: `Not a word: ${invalid.word}`,
        words,
        primaryWord: words[0].word,
        score: 0,
        isBingo: false,
      };
    }
  }

  const isBingo = placed.length === 7;
  const totalScore = words.reduce((sum, w) => sum + w.score, 0) + (isBingo ? 50 : 0);

  return {
    valid: true,
    words,
    primaryWord: words[0].word,
    score: totalScore,
    isBingo,
  };
}

// ---------------------------------------------------------------------------
// Fast Offline Bot AI (anchor + bitmask filtering + cross-word validation)
// ---------------------------------------------------------------------------

export interface BotMoveCandidate {
  placements: Array<{ r: number; c: number; tileId: string; letter: string }>;
  word: string;
  extraWords: string[];
  score: number;
  isBingo: boolean;
}

function getCrossInfo(
  board: BoardCell[][],
  r: number,
  c: number,
  isHorizontal: boolean
): { hasNeighbor: boolean; prefix: string; suffix: string; basePoints: number } {
  const dr = isHorizontal ? 1 : 0;
  const dc = isHorizontal ? 0 : 1;

  let prefix = '';
  let basePoints = 0;
  let cr = r - dr;
  let cc = c - dc;
  while (cr >= 0 && cc >= 0 && board[cr][cc].locked && board[cr][cc].tile) {
    prefix = board[cr][cc].tile!.letter + prefix;
    basePoints += board[cr][cc].tile!.points;
    cr -= dr;
    cc -= dc;
  }

  let suffix = '';
  cr = r + dr;
  cc = c + dc;
  while (cr < BOARD_SIZE && cc < BOARD_SIZE && board[cr][cc].locked && board[cr][cc].tile) {
    suffix += board[cr][cc].tile!.letter;
    basePoints += board[cr][cc].tile!.points;
    cr += dr;
    cc += dc;
  }

  return {
    hasNeighbor: prefix.length > 0 || suffix.length > 0,
    prefix,
    suffix,
    basePoints,
  };
}

export function findBestBotMove(
  board: BoardCell[][],
  botRack: ScrabbleTile[],
  dictionary: ScrabbleDictionary,
  difficulty: ScrabbleDifficulty
): BotMoveCandidate | null {
  if (botRack.length === 0) return null;

  const isEmpty = getBoardIsEmpty(board);
  const startTime = performance.now();
  const timeBudgetMs = difficulty === 'hard' ? 1100 : difficulty === 'medium' ? 650 : 350;

  // Build rack frequency & bitmask
  const rackCounts = new Int8Array(26);
  const rackByLetter: ScrabbleTile[][] = Array.from({ length: 26 }, () => []);
  const blankTiles: ScrabbleTile[] = [];
  let rackMask = 0;

  for (const tile of botRack) {
    if (tile.isBlank) {
      blankTiles.push(tile);
    } else {
      const code = tile.letter.charCodeAt(0) - 65;
      rackCounts[code]++;
      rackByLetter[code].push(tile);
      rackMask |= 1 << code;
    }
  }
  const hasBlanks = blankTiles.length > 0;
  const maxLenToScan = difficulty === 'easy' ? 6 : 8;

  const candidates: BotMoveCandidate[] = [];
  const seenKeys = new Set<string>();

  const tryLine = (isHorizontal: boolean, lineIdx: number) => {
    if (performance.now() - startTime > timeBudgetMs) return;

    // Collect existing locked tiles on this line
    let lineMask = rackMask;
    let lockedCount = 0;
    let touchesAnyCross = false;
    const crossInfos = new Array<{ hasNeighbor: boolean; prefix: string; suffix: string; basePoints: number }>(BOARD_SIZE);

    for (let pos = 0; pos < BOARD_SIZE; pos++) {
      const r = isHorizontal ? lineIdx : pos;
      const c = isHorizontal ? pos : lineIdx;
      const cell = board[r][c];
      if (cell.locked && cell.tile) {
        lockedCount++;
        lineMask |= 1 << (cell.tile.letter.charCodeAt(0) - 65);
        crossInfos[pos] = { hasNeighbor: false, prefix: '', suffix: '', basePoints: 0 };
      } else {
        const info = getCrossInfo(board, r, c, isHorizontal);
        crossInfos[pos] = info;
        if (info.hasNeighbor) touchesAnyCross = true;
      }
    }

    if (!isEmpty && lockedCount === 0 && !touchesAnyCross) return;
    if (isEmpty && lineIdx !== CENTER) return;

    // Precompute valid start slots per length that actually overlap an anchor
    const validStartsByLen = new Map<number, number[]>();

    for (let len = 2; len <= maxLenToScan; len++) {
      const starts: number[] = [];
      for (let start = 0; start <= BOARD_SIZE - len; start++) {
        const end = start + len - 1;
        // Must not attach directly to locked tiles at start-1 or end+1
        if (start > 0) {
          const br = isHorizontal ? lineIdx : start - 1;
          const bc = isHorizontal ? start - 1 : lineIdx;
          if (board[br][bc].locked && board[br][bc].tile) continue;
        }
        if (end < BOARD_SIZE - 1) {
          const ar = isHorizontal ? lineIdx : end + 1;
          const ac = isHorizontal ? end + 1 : lineIdx;
          if (board[ar][ac].locked && board[ar][ac].tile) continue;
        }

        let hasEmpty = false;
        let hasAnchor = false;
        let coversCenter = false;

        for (let p = start; p <= end; p++) {
          const r = isHorizontal ? lineIdx : p;
          const c = isHorizontal ? p : lineIdx;
          if (board[r][c].locked && board[r][c].tile) {
            hasAnchor = true;
          } else {
            hasEmpty = true;
            if (crossInfos[p].hasNeighbor) hasAnchor = true;
            if (r === CENTER && c === CENTER) coversCenter = true;
          }
        }

        if (!hasEmpty) continue;
        if (isEmpty ? !coversCenter : !hasAnchor) continue;
        starts.push(start);
      }
      if (starts.length > 0) {
        validStartsByLen.set(len, starts);
      }
    }

    if (validStartsByLen.size === 0) return;

    for (const [len, starts] of validStartsByLen.entries()) {
      if (performance.now() - startTime > timeBudgetMs) return;
      const wordList = dictionary.wordsByLen.get(len);
      const maskList = dictionary.masksByLen.get(len);
      if (!wordList || !maskList) continue;

      const invMask = ~lineMask;
      const wordCount = wordList.length;

      for (let wi = 0; wi < wordCount; wi++) {
        // Fast bitmask rejection (when no blank tiles are present)
        if (!hasBlanks && (maskList[wi] & invMask) !== 0) continue;

        const word = wordList[wi];

        // Quick upper-bound check against rack+line using blanks if needed
        if (hasBlanks) {
          const diffBits = maskList[wi] & invMask;
          if (diffBits !== 0) {
            // Count missing unique bits quickly
            let bits = diffBits;
            let neededUnique = 0;
            while (bits !== 0) {
              bits &= bits - 1;
              neededUnique++;
              if (neededUnique > blankTiles.length) break;
            }
            if (neededUnique > blankTiles.length) continue;
          }
        }

        for (let si = 0; si < starts.length; si++) {
          const start = starts[si];
          const usedCounts = new Int8Array(26);
          let blanksUsed = 0;
          let placedCount = 0;
          let ok = true;

          // 1. Check board match & rack availability + cross-words
          let mainLetterSum = 0;
          let mainWordMult = 1;
          let crossScoreSum = 0;
          const extraWords: string[] = [];

          for (let offset = 0; offset < len; offset++) {
            const p = start + offset;
            const r = isHorizontal ? lineIdx : p;
            const c = isHorizontal ? p : lineIdx;
            const ch = word[offset];
            const code = ch.charCodeAt(0) - 65;
            const cell = board[r][c];

            if (cell.locked && cell.tile) {
              if (cell.tile.letter !== ch) {
                ok = false;
                break;
              }
              mainLetterSum += cell.tile.points;
            } else {
              // Need tile from rack
              let tilePts = LETTER_POINTS[ch];
              if (usedCounts[code] < rackCounts[code]) {
                usedCounts[code]++;
              } else if (blanksUsed < blankTiles.length) {
                blanksUsed++;
                tilePts = 0;
              } else {
                ok = false;
                break;
              }

              // Validate cross-word if perpendicular neighbors exist
              const cross = crossInfos[p];
              if (cross.hasNeighbor) {
                const crossWord = cross.prefix + ch + cross.suffix;
                if (!dictionary.wordSet.has(crossWord)) {
                  ok = false;
                  break;
                }
                const bonus = BOARD_BONUS[r][c];
                let cLetterPts = tilePts;
                let cMult = 1;
                if (bonus === 'DL') cLetterPts *= 2;
                else if (bonus === 'TL') cLetterPts *= 3;
                else if (bonus === 'DW' || bonus === 'ST') cMult = 2;
                else if (bonus === 'TW') cMult = 3;

                crossScoreSum += (cross.basePoints + cLetterPts) * cMult;
                extraWords.push(crossWord);
              }

              const bonus = BOARD_BONUS[r][c];
              let mLetterPts = tilePts;
              if (bonus === 'DL') mLetterPts *= 2;
              else if (bonus === 'TL') mLetterPts *= 3;
              else if (bonus === 'DW' || bonus === 'ST') mainWordMult *= 2;
              else if (bonus === 'TW') mainWordMult *= 3;

              mainLetterSum += mLetterPts;
              placedCount++;
            }
          }

          if (!ok || placedCount === 0) continue;

          const key = `${isHorizontal ? 'H' : 'V'}:${lineIdx}:${start}:${word}`;
          if (seenKeys.has(key)) continue;
          seenKeys.add(key);

          const isBingo = placedCount === 7;
          const totalScore = mainLetterSum * mainWordMult + crossScoreSum + (isBingo ? 50 : 0);

          // Construct concrete tile placements
          const usedIdx = new Int8Array(26);
          let usedBlankIdx = 0;
          const placements: Array<{ r: number; c: number; tileId: string; letter: string }> = [];

          for (let offset = 0; offset < len; offset++) {
            const p = start + offset;
            const r = isHorizontal ? lineIdx : p;
            const c = isHorizontal ? p : lineIdx;
            if (board[r][c].locked && board[r][c].tile) continue;

            const ch = word[offset];
            const code = ch.charCodeAt(0) - 65;
            if (usedIdx[code] < rackByLetter[code].length) {
              const tile = rackByLetter[code][usedIdx[code]++];
              placements.push({ r, c, tileId: tile.id, letter: ch });
            } else {
              const blank = blankTiles[usedBlankIdx++];
              placements.push({ r, c, tileId: blank.id, letter: ch });
            }
          }

          candidates.push({
            placements,
            word,
            extraWords,
            score: totalScore,
            isBingo,
          });

          // Cap stored candidates once we have plenty
          if (candidates.length > 600 && difficulty !== 'hard') {
            return;
          }
        }
      }
    }
  };

  // Search horizontal & vertical lines (center outward for best early finds)
  const lineOrder = [7, 6, 8, 5, 9, 4, 10, 3, 11, 2, 12, 1, 13, 0, 14];
  for (const idx of lineOrder) {
    tryLine(true, idx);
    tryLine(false, idx);
    if (performance.now() - startTime > timeBudgetMs) break;
  }

  if (candidates.length === 0) return null;

  candidates.sort((a, b) => b.score - a.score);

  if (difficulty === 'hard') {
    return candidates[0];
  }

  if (difficulty === 'medium') {
    // Pick among upper-middle solid moves
    const poolEnd = Math.max(1, Math.min(candidates.length, Math.ceil(candidates.length * 0.45)));
    const poolStart = Math.min(poolEnd - 1, Math.floor(candidates.length * 0.12));
    return candidates[poolStart + Math.floor(Math.random() * (poolEnd - poolStart))];
  }

  // Easy: prefer friendly lower-scoring words (<=18 pts if available)
  const friendly = candidates.filter((c) => c.score <= 18);
  const easyPool = friendly.length > 0 ? friendly : candidates.slice(Math.floor(candidates.length * 0.5));
  return easyPool[Math.floor(Math.random() * easyPool.length)];
}

export function getBonusLabel(bonus: BonusType): string {
  switch (bonus) {
    case 'TW': return 'TW';
    case 'DW': return 'DW';
    case 'TL': return 'TL';
    case 'DL': return 'DL';
    default: return '';
  }
}

export function getBonusSubLabel(bonus: BonusType): string {
  switch (bonus) {
    case 'TW': return '3W';
    case 'DW': return '2W';
    case 'TL': return '3L';
    case 'DL': return '2L';
    default: return '';
  }
}
