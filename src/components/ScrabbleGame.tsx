import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeftRight,
  Check,
  Loader2,
  Pause,
  Play,
  RotateCcw,
  Shuffle,
  SkipForward,
  Star,
  Volume2,
  VolumeX,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import {
  BoardCell,
  BonusType,
  ScrabbleDifficulty,
  ScrabbleGameStatus,
  ScrabbleMode,
  ScrabbleMoveRecord,
  ScrabbleSavedState,
  ScrabbleStats,
  ScrabbleTile,
} from '../types/scrabble';
import {
  BOARD_BONUS,
  BOARD_SIZE,
  ScrabbleDictionary,
  createEmptyBoard,
  createShuffledBag,
  drawTiles,
  evaluateBoardMove,
  findBestBotMove,
  getBonusLabel,
  loadScrabbleDictionary,
  rackPointTotal,
  shuffleArray,
} from '../utils/scrabbleEngine';
import {
  playBingoSound,
  playErrorSound,
  playSuccessSound,
  playWoodPickupSound,
  playWoodPlaceSound,
} from '../utils/sound';

const GAME_STORAGE_KEY = 'cuetile.scrabble.state.v1';
const STATS_STORAGE_KEY = 'cuetile.scrabble.stats.v1';
const MUTE_STORAGE_KEY = 'cuetile.scrabble.muted.v1';

const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');

const DEFAULT_STATS: ScrabbleStats = {
  gamesPlayed: 0,
  wins: 0,
  bestScore: 0,
  bestWord: '',
  bestWordScore: 0,
};

function createFreshGame(
  difficulty: ScrabbleDifficulty,
  mode: ScrabbleMode = 'pvb',
  botDifficultyA: ScrabbleDifficulty = 'medium'
): ScrabbleSavedState {
  const fullBag = createShuffledBag();
  const pDraw = drawTiles(fullBag, 7);
  const bDraw = drawTiles(pDraw.remaining, 7);

  return {
    status: 'PLAYING',
    mode,
    difficulty,
    botDifficultyA,
    board: createEmptyBoard(),
    bag: bDraw.remaining,
    playerRack: pDraw.drawn,
    botRack: bDraw.drawn,
    playerScore: 0,
    botScore: 0,
    turn: 'you',
    consecutivePasses: 0,
    history: [],
    winner: null,
    endReason: null,
    playerPenalty: 0,
    botPenalty: 0,
    bonusAwarded: 0,
  };
}

function loadSavedGame(): ScrabbleSavedState | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(GAME_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as ScrabbleSavedState;
    if (
      parsed &&
      Array.isArray(parsed.board) &&
      parsed.board.length === BOARD_SIZE &&
      Array.isArray(parsed.playerRack) &&
      Array.isArray(parsed.botRack) &&
      Array.isArray(parsed.bag)
    ) {
      return parsed;
    }
    return null;
  } catch {
    return null;
  }
}

function loadStats(): ScrabbleStats {
  if (typeof window === 'undefined') return DEFAULT_STATS;
  try {
    const raw = window.localStorage.getItem(STATS_STORAGE_KEY);
    if (!raw) return DEFAULT_STATS;
    return { ...DEFAULT_STATS, ...(JSON.parse(raw) as Partial<ScrabbleStats>) };
  } catch {
    return DEFAULT_STATS;
  }
}

function bonusSquareClass(bonus: BonusType): string {
  switch (bonus) {
    case 'TW':
      return 'bg-[#b33939] text-white';
    case 'DW':
      return 'bg-[#e08b82] text-[#5c1616]';
    case 'TL':
      return 'bg-[#22649f] text-white';
    case 'DL':
      return 'bg-[#94bedb] text-[#173d5e]';
    case 'ST':
      return 'bg-[#e08b82] text-[#6d1818]';
    default:
      return 'bg-[#efe6d4] text-[#5a4a36]';
  }
}

type SelectionSource =
  | { type: 'rack'; tileId: string }
  | { type: 'board'; r: number; c: number; tileId: string };

export const ScrabbleGame: React.FC = () => {
  const [game, setGame] = useState<ScrabbleSavedState>(
    () => loadSavedGame() ?? { ...createFreshGame('medium'), status: 'TITLE_MENU' as ScrabbleGameStatus }
  );
  const [stats, setStats] = useState<ScrabbleStats>(loadStats);
  const [muted, setMuted] = useState<boolean>(() => {
    try {
      return window.localStorage.getItem(MUTE_STORAGE_KEY) === 'true';
    } catch {
      return false;
    }
  });

  const [dictionary, setDictionary] = useState<ScrabbleDictionary | null>(null);
  const [dictLoading, setDictLoading] = useState(true);
  const [dictError, setDictError] = useState<string | null>(null);

  const [selected, setSelected] = useState<SelectionSource | null>(null);
  const [zoomed, setZoomed] = useState(false);
  const [isBotThinking, setIsBotThinking] = useState(false);
  const [bvbPaused, setBvbPaused] = useState(false);
  const [bvbSpeed, setBvbSpeed] = useState<'slow' | 'normal' | 'fast'>('normal');
  const [notice, setNotice] = useState<string | null>(null);
  const [confirmNewGame, setConfirmNewGame] = useState(false);

  const activeMode: ScrabbleMode = game.mode ?? 'pvb';
  const isBotVsBot = activeMode === 'bvb';
  const botDiffA: ScrabbleDifficulty = game.botDifficultyA ?? 'medium';
  const sideALabel = isBotVsBot ? 'Bot A' : 'You';
  const sideBLabel = isBotVsBot ? 'Bot B' : 'Bot';

  const [blankModal, setBlankModal] = useState<{
    tile: ScrabbleTile;
    targetR: number;
    targetC: number;
    from: SelectionSource;
  } | null>(null);

  const [exchangeOpen, setExchangeOpen] = useState(false);
  const [exchangeIds, setExchangeIds] = useState<Set<string>>(new Set());

  const dragSourceRef = useRef<SelectionSource | null>(null);
  const botTimerRef = useRef<number | null>(null);

  // Persist game state
  useEffect(() => {
    try {
      window.localStorage.setItem(GAME_STORAGE_KEY, JSON.stringify(game));
    } catch {
      // Ignore storage error
    }
  }, [game]);

  // Persist stats
  useEffect(() => {
    try {
      window.localStorage.setItem(STATS_STORAGE_KEY, JSON.stringify(stats));
    } catch {
      // Ignore storage error
    }
  }, [stats]);

  // Persist sound preference
  useEffect(() => {
    try {
      window.localStorage.setItem(MUTE_STORAGE_KEY, muted ? 'true' : 'false');
    } catch {
      // Ignore storage error
    }
  }, [muted]);

  // Load offline English dictionary once
  useEffect(() => {
    let active = true;
    setDictLoading(true);
    setDictError(null);
    loadScrabbleDictionary()
      .then((dict) => {
        if (!active) return;
        setDictionary(dict);
        setDictLoading(false);
      })
      .catch(() => {
        if (!active) return;
        setDictError('Could not load offline dictionary.');
        setDictLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  // Cleanup bot timer on unmount
  useEffect(() => {
    return () => {
      if (botTimerRef.current !== null) {
        window.clearTimeout(botTimerRef.current);
      }
    };
  }, []);

  const clearNoticeLater = useCallback((msg: string) => {
    setNotice(msg);
    window.setTimeout(() => {
      setNotice((cur) => (cur === msg ? null : cur));
    }, 2600);
  }, []);

  const finalizeGameOver = useCallback(
    (
      base: ScrabbleSavedState,
      reason: 'out' | 'passes' | 'resign',
      wentOutBy?: 'you' | 'bot'
    ): ScrabbleSavedState => {
      let playerScore = base.playerScore;
      let botScore = base.botScore;
      let playerPenalty = 0;
      let botPenalty = 0;
      let bonusAwarded = 0;

      if (reason === 'out' && wentOutBy) {
        if (wentOutBy === 'you') {
          bonusAwarded = rackPointTotal(base.botRack);
          playerScore += bonusAwarded;
        } else {
          bonusAwarded = rackPointTotal(base.playerRack);
          botScore += bonusAwarded;
        }
      } else if (reason === 'passes') {
        playerPenalty = rackPointTotal(base.playerRack);
        botPenalty = rackPointTotal(base.botRack);
        playerScore = Math.max(0, playerScore - playerPenalty);
        botScore = Math.max(0, botScore - botPenalty);
      }

      const winner: 'you' | 'bot' | 'tie' =
        reason === 'resign'
          ? 'bot'
          : playerScore > botScore
            ? 'you'
            : botScore > playerScore
              ? 'bot'
              : 'tie';

      if ((base.mode ?? 'pvb') !== 'bvb') {
        setStats((prev) => ({
          gamesPlayed: prev.gamesPlayed + 1,
          wins: winner === 'you' ? prev.wins + 1 : prev.wins,
          bestScore: Math.max(prev.bestScore, playerScore),
          bestWord: prev.bestWord,
          bestWordScore: prev.bestWordScore,
        }));
      }

      return {
        ...base,
        status: 'GAME_OVER',
        playerScore,
        botScore,
        winner,
        endReason: reason,
        playerPenalty,
        botPenalty,
        bonusAwarded,
      };
    },
    []
  );

  // Evaluate pending player tiles in real time
  const pendingCount = useMemo(() => {
    let count = 0;
    for (let r = 0; r < BOARD_SIZE; r++) {
      for (let c = 0; c < BOARD_SIZE; c++) {
        if (game.board[r][c].tile && !game.board[r][c].locked) count++;
      }
    }
    return count;
  }, [game.board]);

  const movePreview = useMemo(() => {
    if (game.status !== 'PLAYING' || game.turn !== 'you' || pendingCount === 0) return null;
    return evaluateBoardMove(game.board, dictionary);
  }, [dictionary, game.board, game.status, game.turn, pendingCount]);

  // Recall all pending tiles back to player rack
  const recallPendingTiles = useCallback(() => {
    if (pendingCount === 0) return;
    playWoodPickupSound(muted);
    setSelected(null);
    setGame((prev) => {
      const nextBoard = prev.board.map((row) => row.map((cell) => ({ ...cell })));
      const returned: ScrabbleTile[] = [];
      for (let r = 0; r < BOARD_SIZE; r++) {
        for (let c = 0; c < BOARD_SIZE; c++) {
          const cell = nextBoard[r][c];
          if (cell.tile && !cell.locked) {
            returned.push(cell.tile.isBlank ? { ...cell.tile, letter: '' } : cell.tile);
            cell.tile = null;
          }
        }
      }
      return {
        ...prev,
        board: nextBoard,
        playerRack: [...prev.playerRack, ...returned],
      };
    });
  }, [muted, pendingCount]);

  // Commit placing a tile onto (r, c)
  const placeTileAt = useCallback(
    (source: SelectionSource, targetR: number, targetC: number, chosenBlankLetter?: string) => {
      if (game.status !== 'PLAYING' || game.turn !== 'you') return;
      if (game.board[targetR][targetC].tile !== null) return;

      const sourceTile =
        source.type === 'rack'
          ? game.playerRack.find((t) => t.id === source.tileId) ?? null
          : game.board[source.r][source.c].tile && !game.board[source.r][source.c].locked
            ? game.board[source.r][source.c].tile
            : null;

      if (!sourceTile) return;

      if (sourceTile.isBlank && !chosenBlankLetter) {
        setBlankModal({ tile: sourceTile, targetR, targetC, from: source });
        return;
      }

      playWoodPlaceSound(muted);
      setSelected(null);

      setGame((prev) => {
        if (prev.status !== 'PLAYING' || prev.turn !== 'you') return prev;
        if (prev.board[targetR][targetC].tile !== null) return prev;

        const nextBoard = prev.board.map((row) => row.map((cell) => ({ ...cell })));
        let nextRack = [...prev.playerRack];
        let tileToPlace: ScrabbleTile | null = null;

        if (source.type === 'rack') {
          const idx = nextRack.findIndex((t) => t.id === source.tileId);
          if (idx === -1) return prev;
          tileToPlace = nextRack[idx];
          nextRack.splice(idx, 1);
        } else {
          const fromCell = nextBoard[source.r][source.c];
          if (!fromCell.tile || fromCell.locked) return prev;
          tileToPlace = fromCell.tile;
          fromCell.tile = null;
        }

        const finalTile = tileToPlace.isBlank
          ? { ...tileToPlace, letter: chosenBlankLetter || tileToPlace.letter }
          : tileToPlace;

        nextBoard[targetR][targetC] = {
          tile: finalTile,
          locked: false,
        };

        return {
          ...prev,
          board: nextBoard,
          playerRack: nextRack,
        };
      });
    },
    [game.board, game.playerRack, game.status, game.turn, muted]
  );

  // Return a single pending tile from board back to rack
  const returnBoardTileToRack = useCallback(
    (r: number, c: number) => {
      const targetCell = game.board[r][c];
      if (!targetCell.tile || targetCell.locked) return;
      playWoodPickupSound(muted);
      setSelected(null);

      setGame((prev) => {
        const cell = prev.board[r][c];
        if (!cell.tile || cell.locked) return prev;
        const nextBoard = prev.board.map((row) => row.map((cl) => ({ ...cl })));
        const tile = nextBoard[r][c].tile!;
        nextBoard[r][c] = { tile: null, locked: false };
        return {
          ...prev,
          board: nextBoard,
          playerRack: [...prev.playerRack, tile.isBlank ? { ...tile, letter: '' } : tile],
        };
      });
    },
    [game.board, muted]
  );

  const handleCellClick = (r: number, c: number) => {
    if (game.status !== 'PLAYING' || game.turn !== 'you' || isBotThinking) return;
    const cell = game.board[r][c];

    if (cell.tile && !cell.locked) {
      if (selected && selected.type === 'board' && selected.r === r && selected.c === c) {
        returnBoardTileToRack(r, c);
      } else {
        playWoodPickupSound(muted);
        setSelected({ type: 'board', r, c, tileId: cell.tile.id });
      }
      return;
    }

    if (!cell.tile && selected) {
      placeTileAt(selected, r, c);
    }
  };

  const handleRackTileClick = (tile: ScrabbleTile) => {
    if (game.status !== 'PLAYING' || game.turn !== 'you' || isBotThinking) return;
    if (selected?.type === 'rack' && selected.tileId === tile.id) {
      setSelected(null);
      return;
    }
    if (selected?.type === 'board') {
      returnBoardTileToRack(selected.r, selected.c);
      return;
    }
    playWoodPickupSound(muted);
    setSelected({ type: 'rack', tileId: tile.id });
  };

  const handleShuffleRack = () => {
    playWoodPickupSound(muted);
    setSelected(null);
    setGame((prev) => ({
      ...prev,
      playerRack: shuffleArray(prev.playerRack),
    }));
  };

  // Player submits their placed word
  const handlePlayWord = () => {
    if (!dictionary || game.status !== 'PLAYING' || game.turn !== 'you') return;
    const evalResult = evaluateBoardMove(game.board, dictionary);

    if (!evalResult.valid) {
      playErrorSound(muted);
      clearNoticeLater(evalResult.error || 'Invalid move');
      return;
    }

    if (evalResult.isBingo) {
      playBingoSound(muted);
    } else {
      playSuccessSound(muted);
    }

    setStats((prev) =>
      evalResult.score > prev.bestWordScore
        ? {
            ...prev,
            bestWord: evalResult.primaryWord,
            bestWordScore: evalResult.score,
          }
        : prev
    );

    setSelected(null);
    setGame((prev) => {
      const nextBoard = prev.board.map((row) =>
        row.map((cell) => {
          if (cell.tile && !cell.locked) {
            return { ...cell, locked: true, isLastPlayerMove: true, isLastBotMove: false };
          }
          return { ...cell, isLastPlayerMove: false };
        })
      );

      const need = Math.max(0, 7 - prev.playerRack.length);
      const { drawn, remaining } = drawTiles(prev.bag, need);
      const nextPlayerRack = [...prev.playerRack, ...drawn];

      const record: ScrabbleMoveRecord = {
        id: `m-${Date.now()}`,
        player: 'you',
        type: 'play',
        word: evalResult.primaryWord,
        extraWords: evalResult.words.slice(1).map((w) => w.word),
        score: evalResult.score,
        isBingo: evalResult.isBingo,
        timestamp: Date.now(),
      };

      const updated: ScrabbleSavedState = {
        ...prev,
        board: nextBoard,
        bag: remaining,
        playerRack: nextPlayerRack,
        playerScore: prev.playerScore + evalResult.score,
        turn: 'bot',
        consecutivePasses: 0,
        history: [record, ...prev.history],
      };

      if (nextPlayerRack.length === 0 && remaining.length === 0) {
        return finalizeGameOver(updated, 'out', 'you');
      }
      return updated;
    });
  };

  const handlePassTurn = () => {
    if (game.status !== 'PLAYING' || game.turn !== 'you') return;
    setSelected(null);
    setGame((prev) => {
      // Return any pending tiles first
      const nextBoard = prev.board.map((row) => row.map((cell) => ({ ...cell })));
      const returned: ScrabbleTile[] = [];
      for (let r = 0; r < BOARD_SIZE; r++) {
        for (let c = 0; c < BOARD_SIZE; c++) {
          const cell = nextBoard[r][c];
          if (cell.tile && !cell.locked) {
            returned.push(cell.tile.isBlank ? { ...cell.tile, letter: '' } : cell.tile);
            cell.tile = null;
          }
        }
      }

      const nextPasses = prev.consecutivePasses + 1;
      const record: ScrabbleMoveRecord = {
        id: `m-${Date.now()}`,
        player: 'you',
        type: 'pass',
        score: 0,
        timestamp: Date.now(),
      };

      const updated: ScrabbleSavedState = {
        ...prev,
        board: nextBoard,
        playerRack: [...prev.playerRack, ...returned],
        turn: 'bot',
        consecutivePasses: nextPasses,
        history: [record, ...prev.history],
      };

      if (nextPasses >= 6) {
        return finalizeGameOver(updated, 'passes');
      }
      return updated;
    });
  };

  const handleConfirmExchange = () => {
    if (exchangeIds.size === 0 || game.bag.length < 7) {
      setExchangeOpen(false);
      return;
    }

    setSelected(null);
    setExchangeOpen(false);
    playWoodPickupSound(muted);

    setGame((prev) => {
      const nextBoard = prev.board.map((row) => row.map((cell) => ({ ...cell })));
      const returnedFromBoard: ScrabbleTile[] = [];
      for (let r = 0; r < BOARD_SIZE; r++) {
        for (let c = 0; c < BOARD_SIZE; c++) {
          const cell = nextBoard[r][c];
          if (cell.tile && !cell.locked) {
            returnedFromBoard.push(cell.tile.isBlank ? { ...cell.tile, letter: '' } : cell.tile);
            cell.tile = null;
          }
        }
      }

      const allRack = [...prev.playerRack, ...returnedFromBoard];
      const keep = allRack.filter((t) => !exchangeIds.has(t.id));
      const swapOut = allRack
        .filter((t) => exchangeIds.has(t.id))
        .map((t) => (t.isBlank ? { ...t, letter: '' } : t));

      const { drawn, remaining } = drawTiles(prev.bag, swapOut.length);
      const nextBag = shuffleArray([...remaining, ...swapOut]);

      const record: ScrabbleMoveRecord = {
        id: `m-${Date.now()}`,
        player: 'you',
        type: 'exchange',
        score: 0,
        exchangedCount: swapOut.length,
        timestamp: Date.now(),
      };

      return {
        ...prev,
        board: nextBoard,
        bag: nextBag,
        playerRack: [...keep, ...drawn],
        turn: 'bot',
        consecutivePasses: 0,
        history: [record, ...prev.history],
      };
    });

    setExchangeIds(new Set());
  };

  // Execute one automated turn for side 'you' (Bot A) or 'bot' (Bot B)
  const executeAutomatedBotTurn = useCallback(
    (side: 'you' | 'bot') => {
      if (!dictionary) return;
      const isSideA = side === 'you';
      const rack = isSideA ? game.playerRack : game.botRack;
      const diff = isSideA ? (game.botDifficultyA ?? 'medium') : game.difficulty;
      const move = findBestBotMove(game.board, rack, dictionary, diff);
      if (move) {
        playWoodPlaceSound(muted);
      }

      setGame((prev) => {
        if (prev.status !== 'PLAYING' || prev.turn !== side) return prev;
        const curRack = isSideA ? prev.playerRack : prev.botRack;
        const nextTurn: 'you' | 'bot' = isSideA ? 'bot' : 'you';

        if (!move) {
          if (prev.bag.length >= 7 && curRack.length > 0) {
            const count = Math.min(3, curRack.length);
            const swapOut = curRack.slice(0, count);
            const keep = curRack.slice(count);
            const { drawn, remaining } = drawTiles(prev.bag, count);
            const record: ScrabbleMoveRecord = {
              id: `${side}-${Date.now()}`,
              player: side,
              type: 'exchange',
              score: 0,
              exchangedCount: count,
              timestamp: Date.now(),
            };
            return {
              ...prev,
              bag: shuffleArray([...remaining, ...swapOut]),
              playerRack: isSideA ? [...keep, ...drawn] : prev.playerRack,
              botRack: isSideA ? prev.botRack : [...keep, ...drawn],
              turn: nextTurn,
              consecutivePasses: 0,
              history: [record, ...prev.history],
            };
          }

          const nextPasses = prev.consecutivePasses + 1;
          const record: ScrabbleMoveRecord = {
            id: `${side}-${Date.now()}`,
            player: side,
            type: 'pass',
            score: 0,
            timestamp: Date.now(),
          };
          const updated: ScrabbleSavedState = {
            ...prev,
            turn: nextTurn,
            consecutivePasses: nextPasses,
            history: [record, ...prev.history],
          };
          if (nextPasses >= 6) {
            return finalizeGameOver(updated, 'passes');
          }
          return updated;
        }

        const nextBoard = prev.board.map((row) =>
          row.map((cell) => ({
            ...cell,
            isLastBotMove: isSideA ? cell.isLastBotMove : false,
            isLastPlayerMove: isSideA ? false : cell.isLastPlayerMove,
          }))
        );
        const usedIds = new Set(move.placements.map((p) => p.tileId));
        const rackMap = new Map(curRack.map((t) => [t.id, t]));

        for (const p of move.placements) {
          const tile = rackMap.get(p.tileId);
          if (!tile) continue;
          nextBoard[p.r][p.c] = {
            tile: tile.isBlank ? { ...tile, letter: p.letter } : tile,
            locked: true,
            isLastPlayerMove: isSideA,
            isLastBotMove: !isSideA,
          };
        }

        const remainingRack = curRack.filter((t) => !usedIds.has(t.id));
        const { drawn, remaining } = drawTiles(prev.bag, Math.max(0, 7 - remainingRack.length));
        const nextRack = [...remainingRack, ...drawn];

        const record: ScrabbleMoveRecord = {
          id: `${side}-${Date.now()}`,
          player: side,
          type: 'play',
          word: move.word,
          extraWords: move.extraWords,
          score: move.score,
          isBingo: move.isBingo,
          timestamp: Date.now(),
        };

        const updated: ScrabbleSavedState = {
          ...prev,
          board: nextBoard,
          bag: remaining,
          playerRack: isSideA ? nextRack : prev.playerRack,
          botRack: isSideA ? prev.botRack : nextRack,
          playerScore: isSideA ? prev.playerScore + move.score : prev.playerScore,
          botScore: isSideA ? prev.botScore : prev.botScore + move.score,
          turn: nextTurn,
          consecutivePasses: 0,
          history: [record, ...prev.history],
        };

        if (nextRack.length === 0 && remaining.length === 0) {
          return finalizeGameOver(updated, 'out', side);
        }
        return updated;
      });
    },
    [dictionary, finalizeGameOver, game.board, game.botDifficultyA, game.botRack, game.difficulty, game.playerRack, muted]
  );

  // Automatic Offline Bot Turn (handles both You vs Bot AND Bot vs Bot)
  useEffect(() => {
    if (game.status !== 'PLAYING' || !dictionary) return;

    const shouldRunBot = isBotVsBot ? !bvbPaused : game.turn === 'bot';
    if (!shouldRunBot) {
      setIsBotThinking(false);
      return;
    }

    const delayMs = isBotVsBot
      ? bvbSpeed === 'fast'
        ? 280
        : bvbSpeed === 'slow'
          ? 1250
          : 680
      : 680;

    setIsBotThinking(true);
    const activeSide = game.turn;

    botTimerRef.current = window.setTimeout(() => {
      executeAutomatedBotTurn(activeSide);
      setIsBotThinking(false);
    }, delayMs);

    return () => {
      if (botTimerRef.current !== null) {
        window.clearTimeout(botTimerRef.current);
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [game.status, game.turn, game.history.length, isBotVsBot, bvbPaused, bvbSpeed, dictionary]);

  const handleStepBotVsBot = () => {
    if (!isBotVsBot || game.status !== 'PLAYING' || !dictionary) return;
    setIsBotThinking(true);
    window.setTimeout(() => {
      executeAutomatedBotTurn(game.turn);
      setIsBotThinking(false);
    }, 30);
  };

  const handleStartNewGame = (
    diff?: ScrabbleDifficulty,
    mode?: ScrabbleMode,
    diffA?: ScrabbleDifficulty
  ) => {
    if (botTimerRef.current !== null) {
      window.clearTimeout(botTimerRef.current);
    }
    setIsBotThinking(false);
    setBvbPaused(false);
    setSelected(null);
    setConfirmNewGame(false);
    setExchangeOpen(false);
    setNotice(null);
    setGame(createFreshGame(diff ?? game.difficulty, mode ?? activeMode, diffA ?? botDiffA));
  };

  const handleChangeDifficulty = (diff: ScrabbleDifficulty) => {
    setGame((prev) => ({ ...prev, difficulty: diff }));
  };

  const handleChangeBotDifficultyA = (diff: ScrabbleDifficulty) => {
    setGame((prev) => ({ ...prev, botDifficultyA: diff }));
  };

  const handleChangeMode = (nextMode: ScrabbleMode) => {
    setGame((prev) => ({ ...prev, mode: nextMode }));
  };

  // Drag & Drop handlers (desktop convenience)
  const handleDragStart = (e: React.DragEvent, source: SelectionSource) => {
    dragSourceRef.current = source;
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', source.tileId);
  };

  const handleCellDrop = (e: React.DragEvent, r: number, c: number) => {
    e.preventDefault();
    const source = dragSourceRef.current;
    dragSourceRef.current = null;
    if (!source) return;
    if (game.board[r][c].tile !== null) return;
    placeTileAt(source, r, c);
  };

  const handleRackDrop = (e: React.DragEvent) => {
    e.preventDefault();
    const source = dragSourceRef.current;
    dragSourceRef.current = null;
    if (source && source.type === 'board') {
      returnBoardTileToRack(source.r, source.c);
    }
  };

  // ---------------------------------------------------------------------------
  // Render: Title Setup Menu
  // ---------------------------------------------------------------------------
  if (game.status === 'TITLE_MENU') {
    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-10 sm:py-16">
        <div className="bg-white border border-slate-200/80 rounded-3xl p-6 sm:p-10 shadow-sm space-y-8 text-center">
          {/* Decorative realistic mini tile row */}
          <div className="flex items-center justify-center gap-1.5 sm:gap-2" aria-hidden="true">
            {[
              ['S', 1],
              ['C', 3],
              ['R', 1],
              ['A', 1],
              ['B', 3],
              ['B', 3],
              ['L', 1],
              ['E', 1],
            ].map(([ch, pt], idx) => (
              <div
                key={idx}
                className="scrabble-tile-wood w-9 h-10 sm:w-12 sm:h-13 rounded-md relative flex items-center justify-center select-none"
                style={{
                  transform: `rotate(${idx % 2 === 0 ? -1.5 : 1.5}deg)`,
                }}
              >
                <span className="font-serif text-lg sm:text-2xl font-bold leading-none">{ch}</span>
                <span className="absolute bottom-0.5 right-1 text-[9px] sm:text-[10px] font-bold leading-none">
                  {pt}
                </span>
              </div>
            ))}
          </div>

          <div className="space-y-2">
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
              Scrabble
            </h1>
            <p className="text-xs sm:text-sm text-slate-500">
              15×15 classic board · 100 tiles · Offline dictionary
            </p>
          </div>

          {/* Mode Switcher */}
          <div className="max-w-xs mx-auto space-y-3">
            <div className="grid grid-cols-2 gap-1 p-1 bg-slate-100 rounded-xl">
              <button
                type="button"
                onClick={() => handleChangeMode('pvb')}
                className={`min-h-[40px] text-xs font-semibold rounded-lg transition-colors ${
                  activeMode === 'pvb'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-500 hover:text-slate-900'
                }`}
              >
                You vs Bot
              </button>
              <button
                type="button"
                onClick={() => handleChangeMode('bvb')}
                className={`min-h-[40px] text-xs font-semibold rounded-lg transition-colors ${
                  activeMode === 'bvb'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-500 hover:text-slate-900'
                }`}
              >
                Bot vs Bot
              </button>
            </div>

            {activeMode === 'bvb' && (
              <div className="space-y-1.5 text-left">
                <p className="text-[11px] font-medium text-slate-500 px-1">Bot A</p>
                <div className="grid grid-cols-3 gap-1 p-1 bg-slate-100 rounded-xl">
                  {(['easy', 'medium', 'hard'] as ScrabbleDifficulty[]).map((level) => (
                    <button
                      key={level}
                      type="button"
                      onClick={() => handleChangeBotDifficultyA(level)}
                      className={`min-h-[36px] text-xs font-semibold capitalize rounded-lg transition-colors ${
                        botDiffA === level
                          ? 'bg-white text-blue-700 shadow-sm'
                          : 'text-slate-500 hover:text-slate-900'
                      }`}
                    >
                      {level}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div className="space-y-1.5 text-left">
              {activeMode === 'bvb' && (
                <p className="text-[11px] font-medium text-slate-500 px-1">Bot B</p>
              )}
              <div className="grid grid-cols-3 gap-1 p-1 bg-slate-100 rounded-xl">
                {(['easy', 'medium', 'hard'] as ScrabbleDifficulty[]).map((level) => (
                  <button
                    key={level}
                    type="button"
                    onClick={() => handleChangeDifficulty(level)}
                    className={`min-h-[36px] text-xs font-semibold capitalize rounded-lg transition-colors ${
                      game.difficulty === level
                        ? 'bg-white text-emerald-700 shadow-sm'
                        : 'text-slate-500 hover:text-slate-900'
                    }`}
                  >
                    {level}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => handleStartNewGame(game.difficulty, activeMode, botDiffA)}
              disabled={dictLoading}
              className="btn-3d-primary min-h-[46px] px-8 py-2.5 text-sm font-semibold rounded-xl inline-flex items-center justify-center gap-2 whitespace-nowrap"
            >
              {dictLoading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Loading words...</span>
                </>
              ) : (
                <span>{activeMode === 'bvb' ? 'Start Match' : 'Start Game'}</span>
              )}
            </button>
          </div>

          {dictError && (
            <p className="text-xs font-medium text-rose-700">{dictError}</p>
          )}

          {stats.gamesPlayed > 0 && (
            <div className="pt-6 border-t border-slate-100 flex flex-wrap items-center justify-center gap-4 text-xs text-slate-500">
              <span>
                Played{' '}
                <strong className="font-mono tabular-nums text-slate-900">{stats.gamesPlayed}</strong>
              </span>
              <span aria-hidden="true" className="text-slate-300">·</span>
              <span>
                Wins <strong className="font-mono tabular-nums text-slate-900">{stats.wins}</strong>
              </span>
              <span aria-hidden="true" className="text-slate-300">·</span>
              <span>
                Best{' '}
                <strong className="font-mono tabular-nums text-slate-900">{stats.bestScore}</strong>
              </span>
              {stats.bestWord && (
                <>
                  <span aria-hidden="true" className="text-slate-300">·</span>
                  <span>
                    Top word{' '}
                    <strong className="font-mono text-slate-900">
                      {stats.bestWord} ({stats.bestWordScore})
                    </strong>
                  </span>
                </>
              )}
            </div>
          )}
        </div>
      </div>
    );
  }

  // ---------------------------------------------------------------------------
  // Render: Active Realistic Scrabble Board + Controls
  // ---------------------------------------------------------------------------
  const isPlayerTurn =
    !isBotVsBot && game.status === 'PLAYING' && game.turn === 'you' && !isBotThinking;
  const activeDisplayRack = isBotVsBot
    ? game.turn === 'you'
      ? game.playerRack
      : game.botRack
    : game.playerRack;

  return (
    <div className="max-w-5xl mx-auto px-2.5 sm:px-6 py-4 sm:py-6">
      {/* Compact Score & Status Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <div className="flex items-center gap-3 sm:gap-5">
          <div className={`px-3 py-1.5 rounded-xl border transition-colors ${
            game.turn === 'you' && game.status === 'PLAYING'
              ? 'bg-white border-blue-500 shadow-sm'
              : 'bg-slate-100/80 border-transparent'
          }`}>
            <div className="text-[11px] font-medium text-slate-500 leading-none mb-1 flex items-center gap-1.5">
              <span>{sideALabel}</span>
              {isBotVsBot && isBotThinking && game.turn === 'you' && (
                <Loader2 className="w-3 h-3 animate-spin text-blue-600" />
              )}
            </div>
            <div className="font-mono tabular-nums text-xl font-bold text-slate-900 leading-none">
              {game.playerScore}
            </div>
          </div>

          <div className={`px-3 py-1.5 rounded-xl border transition-colors ${
            game.turn === 'bot' && game.status === 'PLAYING'
              ? 'bg-white border-emerald-500 shadow-sm'
              : 'bg-slate-100/80 border-transparent'
          }`}>
            <div className="text-[11px] font-medium text-slate-500 leading-none mb-1 flex items-center gap-1.5">
              <span>{sideBLabel}</span>
              {isBotThinking && game.turn === 'bot' && (
                <Loader2 className="w-3 h-3 animate-spin text-emerald-600" />
              )}
            </div>
            <div className="font-mono tabular-nums text-xl font-bold text-slate-900 leading-none">
              {game.botScore}
            </div>
          </div>

          <div className="text-xs text-slate-500 space-y-0.5">
            <div>
              Bag{' '}
              <span className="font-mono tabular-nums font-semibold text-slate-900">
                {game.bag.length}
              </span>
            </div>
            <div className="capitalize">
              {isBotVsBot ? `${botDiffA} vs ${game.difficulty}` : game.difficulty}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setZoomed((z) => !z)}
            aria-label={zoomed ? 'Fit board' : 'Zoom board'}
            className="sm:hidden btn-3d-secondary min-w-[40px] min-h-[40px] flex items-center justify-center rounded-xl"
          >
            {zoomed ? <ZoomOut className="w-4 h-4" /> : <ZoomIn className="w-4 h-4" />}
          </button>

          <button
            type="button"
            onClick={() => setMuted((m) => !m)}
            aria-label={muted ? 'Unmute sounds' : 'Mute sounds'}
            className="btn-3d-secondary min-w-[40px] min-h-[40px] flex items-center justify-center rounded-xl"
          >
            {muted ? <VolumeX className="w-4 h-4 text-slate-400" /> : <Volume2 className="w-4 h-4" />}
          </button>

          {confirmNewGame ? (
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => handleStartNewGame()}
                className="btn-3d-danger min-h-[40px] px-3 text-xs font-semibold rounded-xl whitespace-nowrap"
              >
                Confirm
              </button>
              <button
                type="button"
                onClick={() => setConfirmNewGame(false)}
                className="min-h-[40px] px-2 text-xs font-medium text-slate-500 hover:text-slate-900"
              >
                Cancel
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmNewGame(true)}
              className="btn-3d-secondary min-h-[40px] px-3.5 text-xs font-semibold rounded-xl whitespace-nowrap"
            >
              New
            </button>
          )}
        </div>
      </div>

      {/* Main Layout: Realistic Board + Side Rail on Desktop */}
      <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_272px] gap-5 items-start">
        <div className="space-y-3 min-w-0">
          {/* Walnut-Framed 15x15 Board */}
          <div className={`${zoomed ? 'overflow-x-auto pb-2' : ''}`}>
            <div
              className={`scrabble-frame rounded-2xl p-1.5 sm:p-2.5 mx-auto ${
                zoomed ? 'w-[600px]' : 'w-full max-w-[590px]'
              }`}
            >
              <div
                className="scrabble-grid-surface grid gap-[1px] sm:gap-[2px] p-[2px] sm:p-[3px] rounded-lg aspect-square select-none"
                style={{ gridTemplateColumns: 'repeat(15, minmax(0, 1fr))' }}
              >
                {game.board.map((row, r) =>
                  row.map((cell: BoardCell, c) => {
                    const bonus = BOARD_BONUS[r][c];
                    const isSelectedCell =
                      selected?.type === 'board' && selected.r === r && selected.c === c;
                    const tile = cell.tile;
                    const isPending = Boolean(tile && !cell.locked);

                    return (
                      <button
                        key={`${r}-${c}`}
                        type="button"
                        onClick={() => handleCellClick(r, c)}
                        onDragOver={(e) => {
                          if (!tile && isPlayerTurn) e.preventDefault();
                        }}
                        onDrop={(e) => handleCellDrop(e, r, c)}
                        draggable={isPending && isPlayerTurn}
                        onDragStart={(e) => {
                          if (isPending && tile) {
                            handleDragStart(e, { type: 'board', r, c, tileId: tile.id });
                          }
                        }}
                        aria-label={`Row ${r + 1} Column ${c + 1}${tile ? ` ${tile.letter}` : bonus ? ` ${bonus}` : ''}`}
                        className={`relative aspect-square w-full h-full rounded-[2px] sm:rounded-[3px] flex items-center justify-center overflow-hidden transition-transform focus-visible:outline-2 focus-visible:outline-blue-600 focus-visible:z-10 ${
                          tile
                            ? `scrabble-tile-wood ${
                                isPending
                                  ? 'scrabble-tile-pending z-10'
                                  : cell.isLastBotMove
                                    ? 'scrabble-tile-bot-last'
                                    : cell.isLastPlayerMove && isBotVsBot
                                      ? 'scrabble-tile-player-last'
                                      : ''
                              } ${isSelectedCell ? 'ring-2 ring-blue-600 -translate-y-[1px] z-20' : ''}`
                            : `${bonusSquareClass(bonus)} ${
                                selected && isPlayerTurn ? 'hover:brightness-95 cursor-pointer' : ''
                              }`
                        }`}
                      >
                        {tile ? (
                          <>
                            <span
                              className={`font-serif font-bold leading-none ${
                                zoomed
                                  ? 'text-[17px]'
                                  : 'text-[10px] sm:text-[15px] md:text-[17px]'
                              } ${tile.isBlank ? 'text-slate-700 underline decoration-dotted decoration-slate-400 underline-offset-2' : ''}`}
                            >
                              {tile.letter || '?'}
                            </span>
                            {!tile.isBlank && (
                              <span
                                className={`absolute bottom-[1px] right-[1px] sm:bottom-[2px] sm:right-[2px] font-bold leading-none opacity-80 ${
                                  zoomed ? 'text-[8px]' : 'text-[5.5px] sm:text-[7.5px]'
                                }`}
                              >
                                {tile.points}
                              </span>
                            )}
                          </>
                        ) : bonus === 'ST' ? (
                          <Star className="w-2.5 h-2.5 sm:w-4 sm:h-4 fill-current" />
                        ) : bonus ? (
                          <span
                            className={`font-bold tracking-tight leading-none ${
                              zoomed ? 'text-[9px]' : 'text-[5.5px] sm:text-[8px]'
                            }`}
                          >
                            {getBonusLabel(bonus)}
                          </span>
                        ) : null}
                      </button>
                    );
                  })
                )}
              </div>
            </div>
          </div>

          {/* Live Move Preview / Feedback Line */}
          <div className="min-h-[26px] max-w-[590px] mx-auto px-1 flex items-center justify-between gap-2 text-xs">
            {dictLoading ? (
              <span className="text-slate-500 inline-flex items-center gap-1.5">
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                Loading offline dictionary...
              </span>
            ) : notice ? (
              <span className="font-medium text-rose-700">{notice}</span>
            ) : movePreview ? (
              movePreview.valid ? (
                <div className="flex items-center gap-2 text-emerald-700 font-semibold">
                  <span>{movePreview.words.map((w) => w.word).join(', ')}</span>
                  <span aria-hidden="true" className="text-slate-300">·</span>
                  <span className="font-mono tabular-nums">
                    +{movePreview.score}
                    {movePreview.isBingo ? ' (Bingo)' : ''}
                  </span>
                </div>
              ) : (
                <span className="font-medium text-amber-700">{movePreview.error}</span>
              )
            ) : isBotVsBot ? (
              <span className={`font-medium ${game.turn === 'you' ? 'text-blue-700' : 'text-emerald-700'}`}>
                {bvbPaused
                  ? `Paused · ${game.turn === 'you' ? 'Bot A' : 'Bot B'} next`
                  : `${game.turn === 'you' ? 'Bot A' : 'Bot B'} thinking...`}
              </span>
            ) : isBotThinking ? (
              <span className="text-emerald-700 font-medium">Bot is choosing a word...</span>
            ) : game.turn === 'you' && game.status === 'PLAYING' ? (
              <span className="text-slate-400">
                {selected ? 'Tap a board square to place' : 'Tap a tile to place'}
              </span>
            ) : null}
          </div>

          {/* Realistic Wooden Tile Rack */}
          <div
            onDragOver={(e) => {
              if (isPlayerTurn) e.preventDefault();
            }}
            onDrop={handleRackDrop}
            className="scrabble-tile-rack-wood max-w-[590px] mx-auto rounded-2xl px-2.5 sm:px-4 py-2.5 sm:py-3 flex items-center justify-center gap-1.5 sm:gap-2.5 min-h-[64px] sm:min-h-[76px]"
          >
            {activeDisplayRack.length === 0 ? (
              <span className="text-xs text-amber-100/60">
                {pendingCount > 0 ? 'All tiles placed on board' : 'Empty rack'}
              </span>
            ) : (
              activeDisplayRack.map((tile) => {
                const isSelected = !isBotVsBot && selected?.type === 'rack' && selected.tileId === tile.id;
                return (
                  <button
                    key={tile.id}
                    type="button"
                    disabled={!isPlayerTurn}
                    draggable={isPlayerTurn}
                    onDragStart={(e) => handleDragStart(e, { type: 'rack', tileId: tile.id })}
                    onClick={() => handleRackTileClick(tile)}
                    aria-label={tile.isBlank ? 'Blank tile, 0 points' : `${tile.letter}, ${tile.points} points`}
                    className={`scrabble-tile-wood relative w-11 h-12 sm:w-13 sm:h-14 rounded-lg flex items-center justify-center select-none ${
                      isPlayerTurn ? 'cursor-pointer hover:-translate-y-0.5' : 'cursor-default opacity-95'
                    } ${
                      isSelected ? '-translate-y-2 ring-2 ring-blue-500 shadow-lg' : ''
                    }`}
                  >
                    <span className="font-serif text-xl sm:text-2xl font-bold leading-none">
                      {tile.isBlank ? '' : tile.letter}
                    </span>
                    <span className="absolute bottom-1 right-1.5 text-[10px] font-bold leading-none opacity-80">
                      {tile.isBlank ? '★' : tile.points}
                    </span>
                  </button>
                );
              })
            )}
          </div>

          {/* Tactile Action Bar */}
          {isBotVsBot ? (
            <div className="max-w-[590px] mx-auto grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => setBvbPaused((p) => !p)}
                disabled={game.status !== 'PLAYING'}
                className={`${
                  bvbPaused ? 'btn-3d-primary' : 'btn-3d-secondary'
                } min-h-[44px] px-3 text-xs font-semibold rounded-xl flex items-center justify-center gap-1.5 whitespace-nowrap`}
              >
                {bvbPaused ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
                <span>{bvbPaused ? 'Resume' : 'Pause'}</span>
              </button>

              <button
                type="button"
                onClick={handleStepBotVsBot}
                disabled={game.status !== 'PLAYING' || !bvbPaused || !dictionary}
                className="btn-3d-secondary min-h-[44px] px-3 text-xs font-semibold rounded-xl flex items-center justify-center gap-1.5 whitespace-nowrap"
              >
                <SkipForward className="w-3.5 h-3.5" />
                <span>Step</span>
              </button>

              <button
                type="button"
                onClick={() =>
                  setBvbSpeed((s) => (s === 'slow' ? 'normal' : s === 'normal' ? 'fast' : 'slow'))
                }
                className="btn-3d-secondary min-h-[44px] px-3 text-xs font-semibold rounded-xl flex items-center justify-center capitalize whitespace-nowrap"
              >
                Speed: {bvbSpeed}
              </button>
            </div>
          ) : (
            <div className="max-w-[590px] mx-auto grid grid-cols-5 gap-1.5 sm:gap-2">
              <button
                type="button"
                onClick={recallPendingTiles}
                disabled={!isPlayerTurn || pendingCount === 0}
                className="btn-3d-secondary min-h-[44px] px-2 text-xs font-semibold rounded-xl flex flex-col sm:flex-row items-center justify-center gap-1 whitespace-nowrap"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Recall</span>
              </button>

              <button
                type="button"
                onClick={handleShuffleRack}
                disabled={!isPlayerTurn || game.playerRack.length < 2}
                className="btn-3d-secondary min-h-[44px] px-2 text-xs font-semibold rounded-xl flex flex-col sm:flex-row items-center justify-center gap-1 whitespace-nowrap"
              >
                <Shuffle className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Shuffle</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setExchangeIds(new Set());
                  setExchangeOpen(true);
                }}
                disabled={!isPlayerTurn || game.bag.length < 7}
                className="btn-3d-secondary min-h-[44px] px-2 text-xs font-semibold rounded-xl flex flex-col sm:flex-row items-center justify-center gap-1 whitespace-nowrap"
              >
                <ArrowLeftRight className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Swap</span>
              </button>

              <button
                type="button"
                onClick={handlePassTurn}
                disabled={!isPlayerTurn}
                className="btn-3d-secondary min-h-[44px] px-2 text-xs font-semibold rounded-xl flex items-center justify-center whitespace-nowrap"
              >
                Pass
              </button>

              <button
                type="button"
                onClick={handlePlayWord}
                disabled={!isPlayerTurn || !dictionary || pendingCount === 0}
                className="btn-3d-primary min-h-[44px] px-2.5 text-xs font-semibold rounded-xl flex items-center justify-center gap-1 whitespace-nowrap"
              >
                <span>
                  {movePreview?.valid ? `Play +${movePreview.score}` : 'Play'}
                </span>
              </button>
            </div>
          )}
        </div>

        {/* Desktop & Below-Board Sidebar: Mode + Difficulty + Move History */}
        <aside className="space-y-4">
          <div className="bg-white border border-slate-200/80 rounded-2xl p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-xs font-semibold text-slate-900">Mode</h2>
              <span className="text-[11px] font-mono text-slate-400">
                {dictionary ? `${Math.round(dictionary.size / 1000)}k words` : '...'}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-1 p-1 bg-slate-100 rounded-xl">
              <button
                type="button"
                onClick={() => handleStartNewGame(game.difficulty, 'pvb', botDiffA)}
                className={`min-h-[34px] text-xs font-semibold rounded-lg transition-colors ${
                  activeMode === 'pvb'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-500 hover:text-slate-900'
                }`}
              >
                You vs Bot
              </button>
              <button
                type="button"
                onClick={() => handleStartNewGame(game.difficulty, 'bvb', botDiffA)}
                className={`min-h-[34px] text-xs font-semibold rounded-lg transition-colors ${
                  activeMode === 'bvb'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-500 hover:text-slate-900'
                }`}
              >
                Bot vs Bot
              </button>
            </div>

            {isBotVsBot && (
              <div className="space-y-1.5">
                <p className="text-[11px] font-medium text-blue-700">Bot A</p>
                <div className="grid grid-cols-3 gap-1 p-1 bg-slate-100 rounded-xl">
                  {(['easy', 'medium', 'hard'] as ScrabbleDifficulty[]).map((level) => (
                    <button
                      key={level}
                      type="button"
                      onClick={() => handleChangeBotDifficultyA(level)}
                      className={`min-h-[32px] text-xs font-semibold capitalize rounded-lg transition-colors ${
                        botDiffA === level
                          ? 'bg-white text-slate-900 shadow-sm'
                          : 'text-slate-500 hover:text-slate-900'
                      }`}
                    >
                      {level}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div className="space-y-1.5">
              <p className={`text-[11px] font-medium ${isBotVsBot ? 'text-emerald-700' : 'text-slate-500'}`}>
                {isBotVsBot ? 'Bot B' : 'Bot Level'}
              </p>
              <div className="grid grid-cols-3 gap-1 p-1 bg-slate-100 rounded-xl">
                {(['easy', 'medium', 'hard'] as ScrabbleDifficulty[]).map((level) => (
                  <button
                    key={level}
                    type="button"
                    onClick={() => handleChangeDifficulty(level)}
                    className={`min-h-[32px] text-xs font-semibold capitalize rounded-lg transition-colors ${
                      game.difficulty === level
                        ? 'bg-white text-slate-900 shadow-sm'
                        : 'text-slate-500 hover:text-slate-900'
                    }`}
                  >
                    {level}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="bg-white border border-slate-200/80 rounded-2xl p-4 space-y-2.5">
            <div className="flex items-center justify-between">
              <h2 className="text-xs font-semibold text-slate-900">Moves</h2>
              <span className="text-[11px] font-mono tabular-nums text-slate-400">
                {game.history.length}
              </span>
            </div>

            {game.history.length === 0 ? (
              <p className="text-xs text-slate-400 py-3">No moves yet.</p>
            ) : (
              <ul className="divide-y divide-slate-100 max-h-64 lg:max-h-[360px] overflow-y-auto pr-1 text-xs">
                {game.history.map((m) => (
                  <li key={m.id} className="py-2 flex items-center justify-between gap-2">
                    <div className="min-w-0 truncate">
                      <span
                        className={`font-semibold ${
                          m.player === 'you' ? 'text-blue-700' : 'text-emerald-700'
                        }`}
                      >
                        {m.player === 'you' ? sideALabel : sideBLabel}
                      </span>
                      <span aria-hidden="true" className="mx-1.5 text-slate-300">·</span>
                      <span className="text-slate-800 font-medium">
                        {m.type === 'play'
                          ? m.word
                          : m.type === 'exchange'
                            ? `Swapped ${m.exchangedCount}`
                            : 'Passed'}
                      </span>
                      {m.extraWords && m.extraWords.length > 0 && (
                        <span className="text-slate-400 ml-1">
                          (+{m.extraWords.length})
                        </span>
                      )}
                    </div>
                    {m.type === 'play' && (
                      <span className="font-mono tabular-nums font-semibold text-slate-900 shrink-0">
                        +{m.score}
                      </span>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </div>
        </aside>
      </div>

      {/* Blank Tile Letter Picker Modal */}
      {blankModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-[2px]"
          role="dialog"
          aria-modal="true"
          aria-label="Choose letter for blank tile"
        >
          <div className="bg-white border border-slate-200 rounded-2xl w-full max-w-sm p-5 shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-slate-900">Blank Tile Letter</h3>
              <button
                type="button"
                onClick={() => setBlankModal(null)}
                aria-label="Cancel"
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-900"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="grid grid-cols-6 gap-1.5">
              {ALPHABET.map((letter) => (
                <button
                  key={letter}
                  type="button"
                  onClick={() => {
                    const { from, targetR, targetC } = blankModal;
                    setBlankModal(null);
                    placeTileAt(from, targetR, targetC, letter);
                  }}
                  className="scrabble-tile-wood min-h-[42px] rounded-lg font-serif text-base font-bold hover:-translate-y-0.5"
                >
                  {letter}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Exchange Tiles Modal */}
      {exchangeOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-[2px]"
          role="dialog"
          aria-modal="true"
          aria-label="Swap tiles"
        >
          <div className="bg-white border border-slate-200 rounded-2xl w-full max-w-sm p-5 shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-slate-900">Swap Tiles</h3>
              <button
                type="button"
                onClick={() => setExchangeOpen(false)}
                aria-label="Close"
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-900"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-2 py-2">
              {game.playerRack.map((tile) => {
                const picked = exchangeIds.has(tile.id);
                return (
                  <button
                    key={tile.id}
                    type="button"
                    onClick={() => {
                      setExchangeIds((prev) => {
                        const next = new Set(prev);
                        if (next.has(tile.id)) next.delete(tile.id);
                        else next.add(tile.id);
                        return next;
                      });
                    }}
                    className={`scrabble-tile-wood relative w-11 h-12 rounded-lg flex items-center justify-center ${
                      picked ? 'ring-2 ring-blue-600 -translate-y-1' : 'opacity-80'
                    }`}
                  >
                    <span className="font-serif text-lg font-bold">
                      {tile.isBlank ? '' : tile.letter}
                    </span>
                    <span className="absolute bottom-0.5 right-1 text-[9px] font-bold opacity-80">
                      {tile.isBlank ? '★' : tile.points}
                    </span>
                    {picked && (
                      <span className="absolute -top-1.5 -right-1.5 w-4 h-4 rounded-full bg-blue-600 text-white flex items-center justify-center">
                        <Check className="w-2.5 h-2.5" />
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setExchangeOpen(false)}
                className="min-h-[40px] px-4 text-xs font-semibold text-slate-600 hover:text-slate-900"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmExchange}
                disabled={exchangeIds.size === 0}
                className="btn-3d-primary min-h-[40px] px-5 text-xs font-semibold rounded-xl"
              >
                Swap {exchangeIds.size}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Game Over Modal */}
      {game.status === 'GAME_OVER' && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/45 backdrop-blur-[2px]"
          role="dialog"
          aria-modal="true"
          aria-label="Game Over"
        >
          <div className="bg-white border border-slate-200 rounded-3xl w-full max-w-sm p-6 shadow-2xl space-y-5 text-center">
            <div className="space-y-1">
              <h2 className="text-xl font-bold text-slate-900">
                {game.winner === 'you'
                  ? isBotVsBot
                    ? 'Bot A Won'
                    : 'You Won'
                  : game.winner === 'bot'
                    ? isBotVsBot
                      ? 'Bot B Won'
                      : 'Bot Won'
                    : 'Draw'}
              </h2>
              <p className="text-xs text-slate-500">
                {game.endReason === 'out'
                  ? 'All tiles played'
                  : 'Consecutive passes'}
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3 py-3 border-y border-slate-100">
              <div>
                <div className="text-xs text-slate-500">{sideALabel}</div>
                <div className="font-mono tabular-nums text-2xl font-bold text-slate-900 mt-0.5">
                  {game.playerScore}
                </div>
              </div>
              <div>
                <div className="text-xs text-slate-500">{sideBLabel}</div>
                <div className="font-mono tabular-nums text-2xl font-bold text-slate-900 mt-0.5">
                  {game.botScore}
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => handleStartNewGame()}
              className="btn-3d-primary w-full min-h-[46px] text-sm font-semibold rounded-xl"
            >
              {isBotVsBot ? 'Watch Again' : 'Play Again'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
