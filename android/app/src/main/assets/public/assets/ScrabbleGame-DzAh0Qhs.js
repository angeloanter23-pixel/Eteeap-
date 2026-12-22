import { _ as require_react, a as playWoodPlaceSound, c as VolumeX, d as RotateCcw, f as Play, g as __vitePreload, h as createLucideIcon, i as playWoodPickupSound, l as Volume2, m as Check, n as playErrorSound, o as require_jsx_runtime, p as LoaderCircle, r as playSuccessSound, s as X, t as playBingoSound, u as Shuffle, v as __toESM } from "./index-IBNzudlU.js";
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var ArrowLeftRight = createLucideIcon("arrow-left-right", [
	["path", {
		d: "M8 3 4 7l4 4",
		key: "9rb6wj"
	}],
	["path", {
		d: "M4 7h16",
		key: "6tx8e3"
	}],
	["path", {
		d: "m16 21 4-4-4-4",
		key: "siv7j2"
	}],
	["path", {
		d: "M20 17H4",
		key: "h6l3hr"
	}]
]);
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var Pause = createLucideIcon("pause", [["rect", {
	x: "14",
	y: "3",
	width: "5",
	height: "18",
	rx: "1",
	key: "kaeet6"
}], ["rect", {
	x: "5",
	y: "3",
	width: "5",
	height: "18",
	rx: "1",
	key: "1wsw3u"
}]]);
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var SkipForward = createLucideIcon("skip-forward", [["path", {
	d: "M21 4v16",
	key: "7j8fe9"
}], ["path", {
	d: "M6.029 4.285A2 2 0 0 0 3 6v12a2 2 0 0 0 3.029 1.715l9.997-5.998a2 2 0 0 0 .003-3.432z",
	key: "zs4d6"
}]]);
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var Star = createLucideIcon("star", [["path", {
	d: "M11.525 2.295a.53.53 0 0 1 .95 0l2.31 4.679a2.123 2.123 0 0 0 1.595 1.16l5.166.756a.53.53 0 0 1 .294.904l-3.736 3.638a2.123 2.123 0 0 0-.611 1.878l.882 5.14a.53.53 0 0 1-.771.56l-4.618-2.428a2.122 2.122 0 0 0-1.973 0L6.396 21.01a.53.53 0 0 1-.77-.56l.881-5.139a2.122 2.122 0 0 0-.611-1.879L2.16 9.795a.53.53 0 0 1 .294-.906l5.165-.755a2.122 2.122 0 0 0 1.597-1.16z",
	key: "r04s7s"
}]]);
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var ZoomIn = createLucideIcon("zoom-in", [
	["circle", {
		cx: "11",
		cy: "11",
		r: "8",
		key: "4ej97u"
	}],
	["line", {
		x1: "21",
		x2: "16.65",
		y1: "21",
		y2: "16.65",
		key: "13gj7c"
	}],
	["line", {
		x1: "11",
		x2: "11",
		y1: "8",
		y2: "14",
		key: "1vmskp"
	}],
	["line", {
		x1: "8",
		x2: "14",
		y1: "11",
		y2: "11",
		key: "durymu"
	}]
]);
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var ZoomOut = createLucideIcon("zoom-out", [
	["circle", {
		cx: "11",
		cy: "11",
		r: "8",
		key: "4ej97u"
	}],
	["line", {
		x1: "21",
		x2: "16.65",
		y1: "21",
		y2: "16.65",
		key: "13gj7c"
	}],
	["line", {
		x1: "8",
		x2: "14",
		y1: "11",
		y2: "11",
		key: "durymu"
	}]
]);
// src/utils/scrabbleEngine.ts
var import_react = /* @__PURE__ */ __toESM(require_react(), 1);
var LETTER_POINTS = {
	A: 1,
	B: 3,
	C: 3,
	D: 2,
	E: 1,
	F: 4,
	G: 2,
	H: 4,
	I: 1,
	J: 8,
	K: 5,
	L: 1,
	M: 3,
	N: 1,
	O: 1,
	P: 3,
	Q: 10,
	R: 1,
	S: 1,
	T: 1,
	U: 1,
	V: 4,
	W: 4,
	X: 8,
	Y: 4,
	Z: 10
};
var TILE_DISTRIBUTION = [
	[
		"A",
		9,
		1
	],
	[
		"B",
		2,
		3
	],
	[
		"C",
		2,
		3
	],
	[
		"D",
		4,
		2
	],
	[
		"E",
		12,
		1
	],
	[
		"F",
		2,
		4
	],
	[
		"G",
		3,
		2
	],
	[
		"H",
		2,
		4
	],
	[
		"I",
		9,
		1
	],
	[
		"J",
		1,
		8
	],
	[
		"K",
		1,
		5
	],
	[
		"L",
		4,
		1
	],
	[
		"M",
		2,
		3
	],
	[
		"N",
		6,
		1
	],
	[
		"O",
		8,
		1
	],
	[
		"P",
		2,
		3
	],
	[
		"Q",
		1,
		10
	],
	[
		"R",
		6,
		1
	],
	[
		"S",
		4,
		1
	],
	[
		"T",
		6,
		1
	],
	[
		"U",
		4,
		1
	],
	[
		"V",
		2,
		4
	],
	[
		"W",
		2,
		4
	],
	[
		"X",
		1,
		8
	],
	[
		"Y",
		2,
		4
	],
	[
		"Z",
		1,
		10
	],
	[
		"",
		2,
		0
	]
];
var BOARD_BONUS = [
	"TW .. .. DL .. .. .. TW .. .. .. DL .. .. TW",
	".. DW .. .. .. TL .. .. .. TL .. .. .. DW ..",
	".. .. DW .. .. .. DL .. DL .. .. .. DW .. ..",
	"DL .. .. DW .. .. .. DL .. .. .. DW .. .. DL",
	".. .. .. .. DW .. .. .. .. .. DW .. .. .. ..",
	".. TL .. .. .. TL .. .. .. TL .. .. .. TL ..",
	".. .. DL .. .. .. DL .. DL .. .. .. DL .. ..",
	"TW .. .. DL .. .. .. ST .. .. .. DL .. .. TW",
	".. .. DL .. .. .. DL .. DL .. .. .. DL .. ..",
	".. TL .. .. .. TL .. .. .. TL .. .. .. TL ..",
	".. .. .. .. DW .. .. .. .. .. DW .. .. .. ..",
	"DL .. .. DW .. .. .. DL .. .. .. DW .. .. DL",
	".. .. DW .. .. .. DL .. DL .. .. .. DW .. ..",
	".. DW .. .. .. TL .. .. .. TL .. .. .. DW ..",
	"TW .. .. DL .. .. .. TW .. .. .. DL .. .. TW"
].map((row) => row.split(" ").map((token) => token === ".." ? null : token));
function createEmptyBoard() {
	return Array.from({ length: 15 }, () => Array.from({ length: 15 }, () => ({
		tile: null,
		locked: false
	})));
}
function createShuffledBag() {
	const bag = [];
	let seq = 0;
	for (const [letter, count, points] of TILE_DISTRIBUTION) for (let i = 0; i < count; i++) bag.push({
		id: `t-${letter || "blank"}-${seq++}-${Math.random().toString(36).slice(2, 5)}`,
		letter,
		points,
		isBlank: letter === ""
	});
	return shuffleArray(bag);
}
function shuffleArray(items) {
	const arr = [...items];
	for (let i = arr.length - 1; i > 0; i--) {
		const j = Math.floor(Math.random() * (i + 1));
		[arr[i], arr[j]] = [arr[j], arr[i]];
	}
	return arr;
}
function drawTiles(bag, count) {
	const take = Math.max(0, Math.min(count, bag.length));
	return {
		drawn: bag.slice(0, take),
		remaining: bag.slice(take)
	};
}
function getBoardIsEmpty(board) {
	for (let r = 0; r < 15; r++) for (let c = 0; c < 15; c++) if (board[r][c].locked && board[r][c].tile) return false;
	return true;
}
function rackPointTotal(rack) {
	return rack.reduce((sum, tile) => sum + tile.points, 0);
}
var cachedDictPromise = null;
function computeWordMask(word) {
	let mask = 0;
	for (let i = 0; i < word.length; i++) mask |= 1 << word.charCodeAt(i) - 65;
	return mask;
}
function loadScrabbleDictionary() {
	if (cachedDictPromise) return cachedDictPromise;
	cachedDictPromise = (async () => {
		const mod = await __vitePreload(() => import("./an-array-of-english-words-WeobQIV0.js"), []);
		const rawList = Array.isArray(mod.default) ? mod.default : mod;
		const wordSet = /* @__PURE__ */ new Set();
		const wordsByLen = /* @__PURE__ */ new Map();
		for (let i = 0; i < rawList.length; i++) {
			const w = rawList[i];
			const len = w.length;
			if (len < 2 || len > 15) continue;
			if (!/^[a-zA-Z]+$/.test(w)) continue;
			const upper = w.toUpperCase();
			if (wordSet.has(upper)) continue;
			wordSet.add(upper);
			if (len <= 9) {
				let bucket = wordsByLen.get(len);
				if (!bucket) {
					bucket = [];
					wordsByLen.set(len, bucket);
				}
				bucket.push(upper);
			}
		}
		const masksByLen = /* @__PURE__ */ new Map();
		wordsByLen.forEach((list, len) => {
			const masks = new Uint32Array(list.length);
			for (let i = 0; i < list.length; i++) masks[i] = computeWordMask(list[i]);
			masksByLen.set(len, masks);
		});
		return {
			wordSet,
			wordsByLen,
			masksByLen,
			size: wordSet.size
		};
	})().catch((err) => {
		cachedDictPromise = null;
		throw err;
	});
	return cachedDictPromise;
}
function getPendingCoords(board) {
	const placed = [];
	for (let r = 0; r < 15; r++) for (let c = 0; c < 15; c++) {
		const cell = board[r][c];
		if (cell.tile && !cell.locked) placed.push({
			r,
			c,
			tile: cell.tile
		});
	}
	return placed;
}
function getLineWord(board, r, c, dr, dc, pendingSet) {
	let startR = r;
	let startC = c;
	while (startR - dr >= 0 && startC - dc >= 0 && board[startR - dr][startC - dc].tile !== null) {
		startR -= dr;
		startC -= dc;
	}
	let curR = startR;
	let curC = startC;
	let word = "";
	let letterSum = 0;
	let wordMult = 1;
	const cells = [];
	while (curR < 15 && curC < 15 && board[curR][curC].tile !== null) {
		const tile = board[curR][curC].tile;
		const bonus = pendingSet.has(`${curR},${curC}`) ? BOARD_BONUS[curR][curC] : null;
		let pts = tile.points;
		if (bonus === "DL") pts *= 2;
		else if (bonus === "TL") pts *= 3;
		else if (bonus === "DW" || bonus === "ST") wordMult *= 2;
		else if (bonus === "TW") wordMult *= 3;
		word += tile.letter;
		letterSum += pts;
		cells.push({
			r: curR,
			c: curC
		});
		curR += dr;
		curC += dc;
	}
	return {
		word,
		score: letterSum * wordMult,
		cells
	};
}
function evaluateBoardMove(board, dictionary) {
	const placed = getPendingCoords(board);
	if (placed.length === 0) return {
		valid: false,
		error: "Place tiles on the board",
		words: [],
		primaryWord: "",
		score: 0,
		isBingo: false
	};
	for (const p of placed) if (!p.tile.letter) return {
		valid: false,
		error: "Choose a letter for blank tile",
		words: [],
		primaryWord: "",
		score: 0,
		isBingo: false
	};
	const isFirstMove = getBoardIsEmpty(board);
	const pendingSet = new Set(placed.map((p) => `${p.r},${p.c}`));
	if (isFirstMove && !pendingSet.has(`7,7`)) return {
		valid: false,
		error: "First word must cover ★",
		words: [],
		primaryWord: "",
		score: 0,
		isBingo: false
	};
	const sameRow = placed.every((p) => p.r === placed[0].r);
	const sameCol = placed.every((p) => p.c === placed[0].c);
	if (!sameRow && !sameCol) return {
		valid: false,
		error: "Place tiles in one straight line",
		words: [],
		primaryWord: "",
		score: 0,
		isBingo: false
	};
	let isHorizontal = sameRow;
	if (placed.length === 1) {
		const { r, c } = placed[0];
		isHorizontal = c > 0 && board[r][c - 1].tile !== null || c < 14 && board[r][c + 1].tile !== null;
	}
	if (placed.length > 1) {
		if (isHorizontal) {
			const r = placed[0].r;
			const minC = Math.min(...placed.map((p) => p.c));
			const maxC = Math.max(...placed.map((p) => p.c));
			for (let c = minC; c <= maxC; c++) if (!board[r][c].tile) return {
				valid: false,
				error: "No gaps allowed in word",
				words: [],
				primaryWord: "",
				score: 0,
				isBingo: false
			};
		} else {
			const c = placed[0].c;
			const minR = Math.min(...placed.map((p) => p.r));
			const maxR = Math.max(...placed.map((p) => p.r));
			for (let r = minR; r <= maxR; r++) if (!board[r][c].tile) return {
				valid: false,
				error: "No gaps allowed in word",
				words: [],
				primaryWord: "",
				score: 0,
				isBingo: false
			};
		}
	}
	if (!isFirstMove) {
		let touchesLocked = false;
		for (const { r, c } of placed) {
			const neighbors = [
				[r - 1, c],
				[r + 1, c],
				[r, c - 1],
				[r, c + 1]
			];
			for (const [nr, nc] of neighbors) if (nr >= 0 && nr < 15 && nc >= 0 && nc < 15) {
				if (board[nr][nc].locked && board[nr][nc].tile) {
					touchesLocked = true;
					break;
				}
			}
			if (touchesLocked) break;
		}
		if (!touchesLocked) return {
			valid: false,
			error: "Connect to an existing tile",
			words: [],
			primaryWord: "",
			score: 0,
			isBingo: false
		};
	}
	const words = [];
	const mainDr = isHorizontal ? 0 : 1;
	const mainDc = isHorizontal ? 1 : 0;
	const main = getLineWord(board, placed[0].r, placed[0].c, mainDr, mainDc, pendingSet);
	if (main.word.length >= 2) words.push({
		word: main.word,
		score: main.score
	});
	for (const p of placed) {
		const cross = getLineWord(board, p.r, p.c, mainDc, mainDr, pendingSet);
		if (cross.word.length >= 2) words.push({
			word: cross.word,
			score: cross.score
		});
	}
	if (words.length === 0) return {
		valid: false,
		error: "Word must be at least 2 letters",
		words: [],
		primaryWord: "",
		score: 0,
		isBingo: false
	};
	if (dictionary) {
		const invalid = words.find((w) => !dictionary.wordSet.has(w.word));
		if (invalid) return {
			valid: false,
			error: `Not a word: ${invalid.word}`,
			words,
			primaryWord: words[0].word,
			score: 0,
			isBingo: false
		};
	}
	const isBingo = placed.length === 7;
	const totalScore = words.reduce((sum, w) => sum + w.score, 0) + (isBingo ? 50 : 0);
	return {
		valid: true,
		words,
		primaryWord: words[0].word,
		score: totalScore,
		isBingo
	};
}
function getCrossInfo(board, r, c, isHorizontal) {
	const dr = isHorizontal ? 1 : 0;
	const dc = isHorizontal ? 0 : 1;
	let prefix = "";
	let basePoints = 0;
	let cr = r - dr;
	let cc = c - dc;
	while (cr >= 0 && cc >= 0 && board[cr][cc].locked && board[cr][cc].tile) {
		prefix = board[cr][cc].tile.letter + prefix;
		basePoints += board[cr][cc].tile.points;
		cr -= dr;
		cc -= dc;
	}
	let suffix = "";
	cr = r + dr;
	cc = c + dc;
	while (cr < 15 && cc < 15 && board[cr][cc].locked && board[cr][cc].tile) {
		suffix += board[cr][cc].tile.letter;
		basePoints += board[cr][cc].tile.points;
		cr += dr;
		cc += dc;
	}
	return {
		hasNeighbor: prefix.length > 0 || suffix.length > 0,
		prefix,
		suffix,
		basePoints
	};
}
function findBestBotMove(board, botRack, dictionary, difficulty) {
	if (botRack.length === 0) return null;
	const isEmpty = getBoardIsEmpty(board);
	const startTime = performance.now();
	const timeBudgetMs = difficulty === "hard" ? 1100 : difficulty === "medium" ? 650 : 350;
	const rackCounts = /* @__PURE__ */ new Int8Array(26);
	const rackByLetter = Array.from({ length: 26 }, () => []);
	const blankTiles = [];
	let rackMask = 0;
	for (const tile of botRack) if (tile.isBlank) blankTiles.push(tile);
	else {
		const code = tile.letter.charCodeAt(0) - 65;
		rackCounts[code]++;
		rackByLetter[code].push(tile);
		rackMask |= 1 << code;
	}
	const hasBlanks = blankTiles.length > 0;
	const maxLenToScan = difficulty === "easy" ? 6 : 8;
	const candidates = [];
	const seenKeys = /* @__PURE__ */ new Set();
	const tryLine = (isHorizontal, lineIdx) => {
		if (performance.now() - startTime > timeBudgetMs) return;
		let lineMask = rackMask;
		let lockedCount = 0;
		let touchesAnyCross = false;
		const crossInfos = new Array(15);
		for (let pos = 0; pos < 15; pos++) {
			const r = isHorizontal ? lineIdx : pos;
			const c = isHorizontal ? pos : lineIdx;
			const cell = board[r][c];
			if (cell.locked && cell.tile) {
				lockedCount++;
				lineMask |= 1 << cell.tile.letter.charCodeAt(0) - 65;
				crossInfos[pos] = {
					hasNeighbor: false,
					prefix: "",
					suffix: "",
					basePoints: 0
				};
			} else {
				const info = getCrossInfo(board, r, c, isHorizontal);
				crossInfos[pos] = info;
				if (info.hasNeighbor) touchesAnyCross = true;
			}
		}
		if (!isEmpty && lockedCount === 0 && !touchesAnyCross) return;
		if (isEmpty && lineIdx !== 7) return;
		const validStartsByLen = /* @__PURE__ */ new Map();
		for (let len = 2; len <= maxLenToScan; len++) {
			const starts = [];
			for (let start = 0; start <= 15 - len; start++) {
				const end = start + len - 1;
				if (start > 0) {
					const br = isHorizontal ? lineIdx : start - 1;
					const bc = isHorizontal ? start - 1 : lineIdx;
					if (board[br][bc].locked && board[br][bc].tile) continue;
				}
				if (end < 14) {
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
					if (board[r][c].locked && board[r][c].tile) hasAnchor = true;
					else {
						hasEmpty = true;
						if (crossInfos[p].hasNeighbor) hasAnchor = true;
						if (r === 7 && c === 7) coversCenter = true;
					}
				}
				if (!hasEmpty) continue;
				if (isEmpty ? !coversCenter : !hasAnchor) continue;
				starts.push(start);
			}
			if (starts.length > 0) validStartsByLen.set(len, starts);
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
				if (!hasBlanks && (maskList[wi] & invMask) !== 0) continue;
				const word = wordList[wi];
				if (hasBlanks) {
					const diffBits = maskList[wi] & invMask;
					if (diffBits !== 0) {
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
					const usedCounts = /* @__PURE__ */ new Int8Array(26);
					let blanksUsed = 0;
					let placedCount = 0;
					let ok = true;
					let mainLetterSum = 0;
					let mainWordMult = 1;
					let crossScoreSum = 0;
					const extraWords = [];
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
							let tilePts = LETTER_POINTS[ch];
							if (usedCounts[code] < rackCounts[code]) usedCounts[code]++;
							else if (blanksUsed < blankTiles.length) {
								blanksUsed++;
								tilePts = 0;
							} else {
								ok = false;
								break;
							}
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
								if (bonus === "DL") cLetterPts *= 2;
								else if (bonus === "TL") cLetterPts *= 3;
								else if (bonus === "DW" || bonus === "ST") cMult = 2;
								else if (bonus === "TW") cMult = 3;
								crossScoreSum += (cross.basePoints + cLetterPts) * cMult;
								extraWords.push(crossWord);
							}
							const bonus = BOARD_BONUS[r][c];
							let mLetterPts = tilePts;
							if (bonus === "DL") mLetterPts *= 2;
							else if (bonus === "TL") mLetterPts *= 3;
							else if (bonus === "DW" || bonus === "ST") mainWordMult *= 2;
							else if (bonus === "TW") mainWordMult *= 3;
							mainLetterSum += mLetterPts;
							placedCount++;
						}
					}
					if (!ok || placedCount === 0) continue;
					const key = `${isHorizontal ? "H" : "V"}:${lineIdx}:${start}:${word}`;
					if (seenKeys.has(key)) continue;
					seenKeys.add(key);
					const isBingo = placedCount === 7;
					const totalScore = mainLetterSum * mainWordMult + crossScoreSum + (isBingo ? 50 : 0);
					const usedIdx = /* @__PURE__ */ new Int8Array(26);
					let usedBlankIdx = 0;
					const placements = [];
					for (let offset = 0; offset < len; offset++) {
						const p = start + offset;
						const r = isHorizontal ? lineIdx : p;
						const c = isHorizontal ? p : lineIdx;
						if (board[r][c].locked && board[r][c].tile) continue;
						const ch = word[offset];
						const code = ch.charCodeAt(0) - 65;
						if (usedIdx[code] < rackByLetter[code].length) {
							const tile = rackByLetter[code][usedIdx[code]++];
							placements.push({
								r,
								c,
								tileId: tile.id,
								letter: ch
							});
						} else {
							const blank = blankTiles[usedBlankIdx++];
							placements.push({
								r,
								c,
								tileId: blank.id,
								letter: ch
							});
						}
					}
					candidates.push({
						placements,
						word,
						extraWords,
						score: totalScore,
						isBingo
					});
					if (candidates.length > 600 && difficulty !== "hard") return;
				}
			}
		}
	};
	for (const idx of [
		7,
		6,
		8,
		5,
		9,
		4,
		10,
		3,
		11,
		2,
		12,
		1,
		13,
		0,
		14
	]) {
		tryLine(true, idx);
		tryLine(false, idx);
		if (performance.now() - startTime > timeBudgetMs) break;
	}
	if (candidates.length === 0) return null;
	candidates.sort((a, b) => b.score - a.score);
	if (difficulty === "hard") return candidates[0];
	if (difficulty === "medium") {
		const poolEnd = Math.max(1, Math.min(candidates.length, Math.ceil(candidates.length * .45)));
		const poolStart = Math.min(poolEnd - 1, Math.floor(candidates.length * .12));
		return candidates[poolStart + Math.floor(Math.random() * (poolEnd - poolStart))];
	}
	const friendly = candidates.filter((c) => c.score <= 18);
	const easyPool = friendly.length > 0 ? friendly : candidates.slice(Math.floor(candidates.length * .5));
	return easyPool[Math.floor(Math.random() * easyPool.length)];
}
function getBonusLabel(bonus) {
	switch (bonus) {
		case "TW": return "TW";
		case "DW": return "DW";
		case "TL": return "TL";
		case "DL": return "DL";
		default: return "";
	}
}
// src/components/ScrabbleGame.tsx
var import_jsx_runtime = require_jsx_runtime();
var GAME_STORAGE_KEY = "cuetile.scrabble.state.v1";
var STATS_STORAGE_KEY = "cuetile.scrabble.stats.v1";
var MUTE_STORAGE_KEY = "cuetile.scrabble.muted.v1";
var ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("");
var DEFAULT_STATS = {
	gamesPlayed: 0,
	wins: 0,
	bestScore: 0,
	bestWord: "",
	bestWordScore: 0
};
function createFreshGame(difficulty, mode = "pvb", botDifficultyA = "medium") {
	const pDraw = drawTiles(createShuffledBag(), 7);
	const bDraw = drawTiles(pDraw.remaining, 7);
	return {
		status: "PLAYING",
		mode,
		difficulty,
		botDifficultyA,
		board: createEmptyBoard(),
		bag: bDraw.remaining,
		playerRack: pDraw.drawn,
		botRack: bDraw.drawn,
		playerScore: 0,
		botScore: 0,
		turn: "you",
		consecutivePasses: 0,
		history: [],
		winner: null,
		endReason: null,
		playerPenalty: 0,
		botPenalty: 0,
		bonusAwarded: 0
	};
}
function loadSavedGame() {
	if (typeof window === "undefined") return null;
	try {
		const raw = window.localStorage.getItem(GAME_STORAGE_KEY);
		if (!raw) return null;
		const parsed = JSON.parse(raw);
		if (parsed && Array.isArray(parsed.board) && parsed.board.length === 15 && Array.isArray(parsed.playerRack) && Array.isArray(parsed.botRack) && Array.isArray(parsed.bag)) return parsed;
		return null;
	} catch {
		return null;
	}
}
function loadStats() {
	if (typeof window === "undefined") return DEFAULT_STATS;
	try {
		const raw = window.localStorage.getItem(STATS_STORAGE_KEY);
		if (!raw) return DEFAULT_STATS;
		return {
			...DEFAULT_STATS,
			...JSON.parse(raw)
		};
	} catch {
		return DEFAULT_STATS;
	}
}
function bonusSquareClass(bonus) {
	switch (bonus) {
		case "TW": return "bg-[#b33939] text-white";
		case "DW": return "bg-[#e08b82] text-[#5c1616]";
		case "TL": return "bg-[#22649f] text-white";
		case "DL": return "bg-[#94bedb] text-[#173d5e]";
		case "ST": return "bg-[#e08b82] text-[#6d1818]";
		default: return "bg-[#efe6d4] text-[#5a4a36]";
	}
}
var ScrabbleGame = () => {
	const [game, setGame] = import_react.useState(() => loadSavedGame() ?? {
		...createFreshGame("medium"),
		status: "TITLE_MENU"
	});
	const [stats, setStats] = import_react.useState(loadStats);
	const [muted, setMuted] = import_react.useState(() => {
		try {
			return window.localStorage.getItem(MUTE_STORAGE_KEY) === "true";
		} catch {
			return false;
		}
	});
	const [dictionary, setDictionary] = import_react.useState(null);
	const [dictLoading, setDictLoading] = import_react.useState(true);
	const [dictError, setDictError] = import_react.useState(null);
	const [selected, setSelected] = import_react.useState(null);
	const [zoomed, setZoomed] = import_react.useState(false);
	const [isBotThinking, setIsBotThinking] = import_react.useState(false);
	const [bvbPaused, setBvbPaused] = import_react.useState(false);
	const [bvbSpeed, setBvbSpeed] = import_react.useState("normal");
	const [notice, setNotice] = import_react.useState(null);
	const [confirmNewGame, setConfirmNewGame] = import_react.useState(false);
	const activeMode = game.mode ?? "pvb";
	const isBotVsBot = activeMode === "bvb";
	const botDiffA = game.botDifficultyA ?? "medium";
	const sideALabel = isBotVsBot ? "Bot A" : "You";
	const sideBLabel = isBotVsBot ? "Bot B" : "Bot";
	const [blankModal, setBlankModal] = import_react.useState(null);
	const [exchangeOpen, setExchangeOpen] = import_react.useState(false);
	const [exchangeIds, setExchangeIds] = import_react.useState(/* @__PURE__ */ new Set());
	const dragSourceRef = import_react.useRef(null);
	const botTimerRef = import_react.useRef(null);
	import_react.useEffect(() => {
		try {
			window.localStorage.setItem(GAME_STORAGE_KEY, JSON.stringify(game));
		} catch {}
	}, [game]);
	import_react.useEffect(() => {
		try {
			window.localStorage.setItem(STATS_STORAGE_KEY, JSON.stringify(stats));
		} catch {}
	}, [stats]);
	import_react.useEffect(() => {
		try {
			window.localStorage.setItem(MUTE_STORAGE_KEY, muted ? "true" : "false");
		} catch {}
	}, [muted]);
	import_react.useEffect(() => {
		let active = true;
		setDictLoading(true);
		setDictError(null);
		loadScrabbleDictionary().then((dict) => {
			if (!active) return;
			setDictionary(dict);
			setDictLoading(false);
		}).catch(() => {
			if (!active) return;
			setDictError("Could not load offline dictionary.");
			setDictLoading(false);
		});
		return () => {
			active = false;
		};
	}, []);
	import_react.useEffect(() => {
		return () => {
			if (botTimerRef.current !== null) window.clearTimeout(botTimerRef.current);
		};
	}, []);
	const clearNoticeLater = import_react.useCallback((msg) => {
		setNotice(msg);
		window.setTimeout(() => {
			setNotice((cur) => cur === msg ? null : cur);
		}, 2600);
	}, []);
	const finalizeGameOver = import_react.useCallback((base, reason, wentOutBy) => {
		let playerScore = base.playerScore;
		let botScore = base.botScore;
		let playerPenalty = 0;
		let botPenalty = 0;
		let bonusAwarded = 0;
		if (reason === "out" && wentOutBy) {
			if (wentOutBy === "you") {
				bonusAwarded = rackPointTotal(base.botRack);
				playerScore += bonusAwarded;
			} else {
				bonusAwarded = rackPointTotal(base.playerRack);
				botScore += bonusAwarded;
			}
		} else if (reason === "passes") {
			playerPenalty = rackPointTotal(base.playerRack);
			botPenalty = rackPointTotal(base.botRack);
			playerScore = Math.max(0, playerScore - playerPenalty);
			botScore = Math.max(0, botScore - botPenalty);
		}
		const winner = reason === "resign" ? "bot" : playerScore > botScore ? "you" : botScore > playerScore ? "bot" : "tie";
		if ((base.mode ?? "pvb") !== "bvb") setStats((prev) => ({
			gamesPlayed: prev.gamesPlayed + 1,
			wins: winner === "you" ? prev.wins + 1 : prev.wins,
			bestScore: Math.max(prev.bestScore, playerScore),
			bestWord: prev.bestWord,
			bestWordScore: prev.bestWordScore
		}));
		return {
			...base,
			status: "GAME_OVER",
			playerScore,
			botScore,
			winner,
			endReason: reason,
			playerPenalty,
			botPenalty,
			bonusAwarded
		};
	}, []);
	const pendingCount = import_react.useMemo(() => {
		let count = 0;
		for (let r = 0; r < 15; r++) for (let c = 0; c < 15; c++) if (game.board[r][c].tile && !game.board[r][c].locked) count++;
		return count;
	}, [game.board]);
	const movePreview = import_react.useMemo(() => {
		if (game.status !== "PLAYING" || game.turn !== "you" || pendingCount === 0) return null;
		return evaluateBoardMove(game.board, dictionary);
	}, [
		dictionary,
		game.board,
		game.status,
		game.turn,
		pendingCount
	]);
	const recallPendingTiles = import_react.useCallback(() => {
		if (pendingCount === 0) return;
		playWoodPickupSound(muted);
		setSelected(null);
		setGame((prev) => {
			const nextBoard = prev.board.map((row) => row.map((cell) => ({ ...cell })));
			const returned = [];
			for (let r = 0; r < 15; r++) for (let c = 0; c < 15; c++) {
				const cell = nextBoard[r][c];
				if (cell.tile && !cell.locked) {
					returned.push(cell.tile.isBlank ? {
						...cell.tile,
						letter: ""
					} : cell.tile);
					cell.tile = null;
				}
			}
			return {
				...prev,
				board: nextBoard,
				playerRack: [...prev.playerRack, ...returned]
			};
		});
	}, [muted, pendingCount]);
	const placeTileAt = import_react.useCallback((source, targetR, targetC, chosenBlankLetter) => {
		if (game.status !== "PLAYING" || game.turn !== "you") return;
		if (game.board[targetR][targetC].tile !== null) return;
		const sourceTile = source.type === "rack" ? game.playerRack.find((t) => t.id === source.tileId) ?? null : game.board[source.r][source.c].tile && !game.board[source.r][source.c].locked ? game.board[source.r][source.c].tile : null;
		if (!sourceTile) return;
		if (sourceTile.isBlank && !chosenBlankLetter) {
			setBlankModal({
				tile: sourceTile,
				targetR,
				targetC,
				from: source
			});
			return;
		}
		playWoodPlaceSound(muted);
		setSelected(null);
		setGame((prev) => {
			if (prev.status !== "PLAYING" || prev.turn !== "you") return prev;
			if (prev.board[targetR][targetC].tile !== null) return prev;
			const nextBoard = prev.board.map((row) => row.map((cell) => ({ ...cell })));
			let nextRack = [...prev.playerRack];
			let tileToPlace = null;
			if (source.type === "rack") {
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
			const finalTile = tileToPlace.isBlank ? {
				...tileToPlace,
				letter: chosenBlankLetter || tileToPlace.letter
			} : tileToPlace;
			nextBoard[targetR][targetC] = {
				tile: finalTile,
				locked: false
			};
			return {
				...prev,
				board: nextBoard,
				playerRack: nextRack
			};
		});
	}, [
		game.board,
		game.playerRack,
		game.status,
		game.turn,
		muted
	]);
	const returnBoardTileToRack = import_react.useCallback((r, c) => {
		const targetCell = game.board[r][c];
		if (!targetCell.tile || targetCell.locked) return;
		playWoodPickupSound(muted);
		setSelected(null);
		setGame((prev) => {
			const cell = prev.board[r][c];
			if (!cell.tile || cell.locked) return prev;
			const nextBoard = prev.board.map((row) => row.map((cl) => ({ ...cl })));
			const tile = nextBoard[r][c].tile;
			nextBoard[r][c] = {
				tile: null,
				locked: false
			};
			return {
				...prev,
				board: nextBoard,
				playerRack: [...prev.playerRack, tile.isBlank ? {
					...tile,
					letter: ""
				} : tile]
			};
		});
	}, [game.board, muted]);
	const handleCellClick = (r, c) => {
		if (game.status !== "PLAYING" || game.turn !== "you" || isBotThinking) return;
		const cell = game.board[r][c];
		if (cell.tile && !cell.locked) {
			if (selected && selected.type === "board" && selected.r === r && selected.c === c) returnBoardTileToRack(r, c);
			else {
				playWoodPickupSound(muted);
				setSelected({
					type: "board",
					r,
					c,
					tileId: cell.tile.id
				});
			}
			return;
		}
		if (!cell.tile && selected) placeTileAt(selected, r, c);
	};
	const handleRackTileClick = (tile) => {
		if (game.status !== "PLAYING" || game.turn !== "you" || isBotThinking) return;
		if (selected?.type === "rack" && selected.tileId === tile.id) {
			setSelected(null);
			return;
		}
		if (selected?.type === "board") {
			returnBoardTileToRack(selected.r, selected.c);
			return;
		}
		playWoodPickupSound(muted);
		setSelected({
			type: "rack",
			tileId: tile.id
		});
	};
	const handleShuffleRack = () => {
		playWoodPickupSound(muted);
		setSelected(null);
		setGame((prev) => ({
			...prev,
			playerRack: shuffleArray(prev.playerRack)
		}));
	};
	const handlePlayWord = () => {
		if (!dictionary || game.status !== "PLAYING" || game.turn !== "you") return;
		const evalResult = evaluateBoardMove(game.board, dictionary);
		if (!evalResult.valid) {
			playErrorSound(muted);
			clearNoticeLater(evalResult.error || "Invalid move");
			return;
		}
		if (evalResult.isBingo) playBingoSound(muted);
		else playSuccessSound(muted);
		setStats((prev) => evalResult.score > prev.bestWordScore ? {
			...prev,
			bestWord: evalResult.primaryWord,
			bestWordScore: evalResult.score
		} : prev);
		setSelected(null);
		setGame((prev) => {
			const nextBoard = prev.board.map((row) => row.map((cell) => {
				if (cell.tile && !cell.locked) return {
					...cell,
					locked: true,
					isLastPlayerMove: true,
					isLastBotMove: false
				};
				return {
					...cell,
					isLastPlayerMove: false
				};
			}));
			const need = Math.max(0, 7 - prev.playerRack.length);
			const { drawn, remaining } = drawTiles(prev.bag, need);
			const nextPlayerRack = [...prev.playerRack, ...drawn];
			const record = {
				id: `m-${Date.now()}`,
				player: "you",
				type: "play",
				word: evalResult.primaryWord,
				extraWords: evalResult.words.slice(1).map((w) => w.word),
				score: evalResult.score,
				isBingo: evalResult.isBingo,
				timestamp: Date.now()
			};
			const updated = {
				...prev,
				board: nextBoard,
				bag: remaining,
				playerRack: nextPlayerRack,
				playerScore: prev.playerScore + evalResult.score,
				turn: "bot",
				consecutivePasses: 0,
				history: [record, ...prev.history]
			};
			if (nextPlayerRack.length === 0 && remaining.length === 0) return finalizeGameOver(updated, "out", "you");
			return updated;
		});
	};
	const handlePassTurn = () => {
		if (game.status !== "PLAYING" || game.turn !== "you") return;
		setSelected(null);
		setGame((prev) => {
			const nextBoard = prev.board.map((row) => row.map((cell) => ({ ...cell })));
			const returned = [];
			for (let r = 0; r < 15; r++) for (let c = 0; c < 15; c++) {
				const cell = nextBoard[r][c];
				if (cell.tile && !cell.locked) {
					returned.push(cell.tile.isBlank ? {
						...cell.tile,
						letter: ""
					} : cell.tile);
					cell.tile = null;
				}
			}
			const nextPasses = prev.consecutivePasses + 1;
			const record = {
				id: `m-${Date.now()}`,
				player: "you",
				type: "pass",
				score: 0,
				timestamp: Date.now()
			};
			const updated = {
				...prev,
				board: nextBoard,
				playerRack: [...prev.playerRack, ...returned],
				turn: "bot",
				consecutivePasses: nextPasses,
				history: [record, ...prev.history]
			};
			if (nextPasses >= 6) return finalizeGameOver(updated, "passes");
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
			const returnedFromBoard = [];
			for (let r = 0; r < 15; r++) for (let c = 0; c < 15; c++) {
				const cell = nextBoard[r][c];
				if (cell.tile && !cell.locked) {
					returnedFromBoard.push(cell.tile.isBlank ? {
						...cell.tile,
						letter: ""
					} : cell.tile);
					cell.tile = null;
				}
			}
			const allRack = [...prev.playerRack, ...returnedFromBoard];
			const keep = allRack.filter((t) => !exchangeIds.has(t.id));
			const swapOut = allRack.filter((t) => exchangeIds.has(t.id)).map((t) => t.isBlank ? {
				...t,
				letter: ""
			} : t);
			const { drawn, remaining } = drawTiles(prev.bag, swapOut.length);
			const nextBag = shuffleArray([...remaining, ...swapOut]);
			const record = {
				id: `m-${Date.now()}`,
				player: "you",
				type: "exchange",
				score: 0,
				exchangedCount: swapOut.length,
				timestamp: Date.now()
			};
			return {
				...prev,
				board: nextBoard,
				bag: nextBag,
				playerRack: [...keep, ...drawn],
				turn: "bot",
				consecutivePasses: 0,
				history: [record, ...prev.history]
			};
		});
		setExchangeIds(/* @__PURE__ */ new Set());
	};
	const executeAutomatedBotTurn = import_react.useCallback((side) => {
		if (!dictionary) return;
		const isSideA = side === "you";
		const rack = isSideA ? game.playerRack : game.botRack;
		const diff = isSideA ? game.botDifficultyA ?? "medium" : game.difficulty;
		const move = findBestBotMove(game.board, rack, dictionary, diff);
		if (move) playWoodPlaceSound(muted);
		setGame((prev) => {
			if (prev.status !== "PLAYING" || prev.turn !== side) return prev;
			const curRack = isSideA ? prev.playerRack : prev.botRack;
			const nextTurn = isSideA ? "bot" : "you";
			if (!move) {
				if (prev.bag.length >= 7 && curRack.length > 0) {
					const count = Math.min(3, curRack.length);
					const swapOut = curRack.slice(0, count);
					const keep = curRack.slice(count);
					const { drawn, remaining } = drawTiles(prev.bag, count);
					const record = {
						id: `${side}-${Date.now()}`,
						player: side,
						type: "exchange",
						score: 0,
						exchangedCount: count,
						timestamp: Date.now()
					};
					return {
						...prev,
						bag: shuffleArray([...remaining, ...swapOut]),
						playerRack: isSideA ? [...keep, ...drawn] : prev.playerRack,
						botRack: isSideA ? prev.botRack : [...keep, ...drawn],
						turn: nextTurn,
						consecutivePasses: 0,
						history: [record, ...prev.history]
					};
				}
				const nextPasses = prev.consecutivePasses + 1;
				const record = {
					id: `${side}-${Date.now()}`,
					player: side,
					type: "pass",
					score: 0,
					timestamp: Date.now()
				};
				const updated = {
					...prev,
					turn: nextTurn,
					consecutivePasses: nextPasses,
					history: [record, ...prev.history]
				};
				if (nextPasses >= 6) return finalizeGameOver(updated, "passes");
				return updated;
			}
			const nextBoard = prev.board.map((row) => row.map((cell) => ({
				...cell,
				isLastBotMove: isSideA ? cell.isLastBotMove : false,
				isLastPlayerMove: isSideA ? false : cell.isLastPlayerMove
			})));
			const usedIds = new Set(move.placements.map((p) => p.tileId));
			const rackMap = new Map(curRack.map((t) => [t.id, t]));
			for (const p of move.placements) {
				const tile = rackMap.get(p.tileId);
				if (!tile) continue;
				nextBoard[p.r][p.c] = {
					tile: tile.isBlank ? {
						...tile,
						letter: p.letter
					} : tile,
					locked: true,
					isLastPlayerMove: isSideA,
					isLastBotMove: !isSideA
				};
			}
			const remainingRack = curRack.filter((t) => !usedIds.has(t.id));
			const { drawn, remaining } = drawTiles(prev.bag, Math.max(0, 7 - remainingRack.length));
			const nextRack = [...remainingRack, ...drawn];
			const record = {
				id: `${side}-${Date.now()}`,
				player: side,
				type: "play",
				word: move.word,
				extraWords: move.extraWords,
				score: move.score,
				isBingo: move.isBingo,
				timestamp: Date.now()
			};
			const updated = {
				...prev,
				board: nextBoard,
				bag: remaining,
				playerRack: isSideA ? nextRack : prev.playerRack,
				botRack: isSideA ? prev.botRack : nextRack,
				playerScore: isSideA ? prev.playerScore + move.score : prev.playerScore,
				botScore: isSideA ? prev.botScore : prev.botScore + move.score,
				turn: nextTurn,
				consecutivePasses: 0,
				history: [record, ...prev.history]
			};
			if (nextRack.length === 0 && remaining.length === 0) return finalizeGameOver(updated, "out", side);
			return updated;
		});
	}, [
		dictionary,
		finalizeGameOver,
		game.board,
		game.botDifficultyA,
		game.botRack,
		game.difficulty,
		game.playerRack,
		muted
	]);
	import_react.useEffect(() => {
		if (game.status !== "PLAYING" || !dictionary) return;
		if (!(isBotVsBot ? !bvbPaused : game.turn === "bot")) {
			setIsBotThinking(false);
			return;
		}
		const delayMs = isBotVsBot ? bvbSpeed === "fast" ? 280 : bvbSpeed === "slow" ? 1250 : 680 : 680;
		setIsBotThinking(true);
		const activeSide = game.turn;
		botTimerRef.current = window.setTimeout(() => {
			executeAutomatedBotTurn(activeSide);
			setIsBotThinking(false);
		}, delayMs);
		return () => {
			if (botTimerRef.current !== null) window.clearTimeout(botTimerRef.current);
		};
	}, [
		game.status,
		game.turn,
		game.history.length,
		isBotVsBot,
		bvbPaused,
		bvbSpeed,
		dictionary
	]);
	const handleStepBotVsBot = () => {
		if (!isBotVsBot || game.status !== "PLAYING" || !dictionary) return;
		setIsBotThinking(true);
		window.setTimeout(() => {
			executeAutomatedBotTurn(game.turn);
			setIsBotThinking(false);
		}, 30);
	};
	const handleStartNewGame = (diff, mode, diffA) => {
		if (botTimerRef.current !== null) window.clearTimeout(botTimerRef.current);
		setIsBotThinking(false);
		setBvbPaused(false);
		setSelected(null);
		setConfirmNewGame(false);
		setExchangeOpen(false);
		setNotice(null);
		setGame(createFreshGame(diff ?? game.difficulty, mode ?? activeMode, diffA ?? botDiffA));
	};
	const handleChangeDifficulty = (diff) => {
		setGame((prev) => ({
			...prev,
			difficulty: diff
		}));
	};
	const handleChangeBotDifficultyA = (diff) => {
		setGame((prev) => ({
			...prev,
			botDifficultyA: diff
		}));
	};
	const handleChangeMode = (nextMode) => {
		setGame((prev) => ({
			...prev,
			mode: nextMode
		}));
	};
	const handleDragStart = (e, source) => {
		dragSourceRef.current = source;
		e.dataTransfer.effectAllowed = "move";
		e.dataTransfer.setData("text/plain", source.tileId);
	};
	const handleCellDrop = (e, r, c) => {
		e.preventDefault();
		const source = dragSourceRef.current;
		dragSourceRef.current = null;
		if (!source) return;
		if (game.board[r][c].tile !== null) return;
		placeTileAt(source, r, c);
	};
	const handleRackDrop = (e) => {
		e.preventDefault();
		const source = dragSourceRef.current;
		dragSourceRef.current = null;
		if (source && source.type === "board") returnBoardTileToRack(source.r, source.c);
	};
	if (game.status === "TITLE_MENU") return /* @__PURE__ */ import_jsx_runtime.jsx("div", {
		className: "max-w-3xl mx-auto px-4 sm:px-6 py-10 sm:py-16",
		children: /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
			className: "bg-white border border-slate-200/80 rounded-3xl p-6 sm:p-10 shadow-sm space-y-8 text-center",
			children: [
				/* @__PURE__ */ import_jsx_runtime.jsx("div", {
					className: "flex items-center justify-center gap-1.5 sm:gap-2",
					"aria-hidden": "true",
					children: [
						["S", 1],
						["C", 3],
						["R", 1],
						["A", 1],
						["B", 3],
						["B", 3],
						["L", 1],
						["E", 1]
					].map(([ch, pt], idx) => /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
						className: "scrabble-tile-wood w-9 h-10 sm:w-12 sm:h-13 rounded-md relative flex items-center justify-center select-none",
						style: { transform: `rotate(${idx % 2 === 0 ? -1.5 : 1.5}deg)` },
						children: [/* @__PURE__ */ import_jsx_runtime.jsx("span", {
							className: "font-serif text-lg sm:text-2xl font-bold leading-none",
							children: ch
						}), /* @__PURE__ */ import_jsx_runtime.jsx("span", {
							className: "absolute bottom-0.5 right-1 text-[9px] sm:text-[10px] font-bold leading-none",
							children: pt
						})]
					}, idx))
				}),
				/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
					className: "space-y-2",
					children: [/* @__PURE__ */ import_jsx_runtime.jsx("h1", {
						className: "text-2xl sm:text-3xl font-bold tracking-tight text-slate-900",
						children: "Scrabble"
					}), /* @__PURE__ */ import_jsx_runtime.jsx("p", {
						className: "text-xs sm:text-sm text-slate-500",
						children: "15×15 classic board · 100 tiles · Offline dictionary"
					})]
				}),
				/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
					className: "max-w-xs mx-auto space-y-3",
					children: [
						/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
							className: "grid grid-cols-2 gap-1 p-1 bg-slate-100 rounded-xl",
							children: [/* @__PURE__ */ import_jsx_runtime.jsx("button", {
								type: "button",
								onClick: () => handleChangeMode("pvb"),
								className: `min-h-[40px] text-xs font-semibold rounded-lg transition-colors ${activeMode === "pvb" ? "bg-white text-slate-900 shadow-sm" : "text-slate-500 hover:text-slate-900"}`,
								children: "You vs Bot"
							}), /* @__PURE__ */ import_jsx_runtime.jsx("button", {
								type: "button",
								onClick: () => handleChangeMode("bvb"),
								className: `min-h-[40px] text-xs font-semibold rounded-lg transition-colors ${activeMode === "bvb" ? "bg-white text-slate-900 shadow-sm" : "text-slate-500 hover:text-slate-900"}`,
								children: "Bot vs Bot"
							})]
						}),
						activeMode === "bvb" && /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
							className: "space-y-1.5 text-left",
							children: [/* @__PURE__ */ import_jsx_runtime.jsx("p", {
								className: "text-[11px] font-medium text-slate-500 px-1",
								children: "Bot A"
							}), /* @__PURE__ */ import_jsx_runtime.jsx("div", {
								className: "grid grid-cols-3 gap-1 p-1 bg-slate-100 rounded-xl",
								children: [
									"easy",
									"medium",
									"hard"
								].map((level) => /* @__PURE__ */ import_jsx_runtime.jsx("button", {
									type: "button",
									onClick: () => handleChangeBotDifficultyA(level),
									className: `min-h-[36px] text-xs font-semibold capitalize rounded-lg transition-colors ${botDiffA === level ? "bg-white text-blue-700 shadow-sm" : "text-slate-500 hover:text-slate-900"}`,
									children: level
								}, level))
							})]
						}),
						/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
							className: "space-y-1.5 text-left",
							children: [activeMode === "bvb" && /* @__PURE__ */ import_jsx_runtime.jsx("p", {
								className: "text-[11px] font-medium text-slate-500 px-1",
								children: "Bot B"
							}), /* @__PURE__ */ import_jsx_runtime.jsx("div", {
								className: "grid grid-cols-3 gap-1 p-1 bg-slate-100 rounded-xl",
								children: [
									"easy",
									"medium",
									"hard"
								].map((level) => /* @__PURE__ */ import_jsx_runtime.jsx("button", {
									type: "button",
									onClick: () => handleChangeDifficulty(level),
									className: `min-h-[36px] text-xs font-semibold capitalize rounded-lg transition-colors ${game.difficulty === level ? "bg-white text-emerald-700 shadow-sm" : "text-slate-500 hover:text-slate-900"}`,
									children: level
								}, level))
							})]
						})
					]
				}),
				/* @__PURE__ */ import_jsx_runtime.jsx("div", {
					className: "flex flex-col sm:flex-row items-center justify-center gap-3",
					children: /* @__PURE__ */ import_jsx_runtime.jsx("button", {
						type: "button",
						onClick: () => handleStartNewGame(game.difficulty, activeMode, botDiffA),
						disabled: dictLoading,
						className: "btn-3d-primary min-h-[46px] px-8 py-2.5 text-sm font-semibold rounded-xl inline-flex items-center justify-center gap-2 whitespace-nowrap",
						children: dictLoading ? /* @__PURE__ */ import_jsx_runtime.jsxs(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ import_jsx_runtime.jsx(LoaderCircle, { className: "w-4 h-4 animate-spin" }), /* @__PURE__ */ import_jsx_runtime.jsx("span", { children: "Loading words..." })] }) : /* @__PURE__ */ import_jsx_runtime.jsx("span", { children: activeMode === "bvb" ? "Start Match" : "Start Game" })
					})
				}),
				dictError && /* @__PURE__ */ import_jsx_runtime.jsx("p", {
					className: "text-xs font-medium text-rose-700",
					children: dictError
				}),
				stats.gamesPlayed > 0 && /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
					className: "pt-6 border-t border-slate-100 flex flex-wrap items-center justify-center gap-4 text-xs text-slate-500",
					children: [
						/* @__PURE__ */ import_jsx_runtime.jsxs("span", { children: [
							"Played",
							" ",
							/* @__PURE__ */ import_jsx_runtime.jsx("strong", {
								className: "font-mono tabular-nums text-slate-900",
								children: stats.gamesPlayed
							})
						] }),
						/* @__PURE__ */ import_jsx_runtime.jsx("span", {
							"aria-hidden": "true",
							className: "text-slate-300",
							children: "·"
						}),
						/* @__PURE__ */ import_jsx_runtime.jsxs("span", { children: ["Wins ", /* @__PURE__ */ import_jsx_runtime.jsx("strong", {
							className: "font-mono tabular-nums text-slate-900",
							children: stats.wins
						})] }),
						/* @__PURE__ */ import_jsx_runtime.jsx("span", {
							"aria-hidden": "true",
							className: "text-slate-300",
							children: "·"
						}),
						/* @__PURE__ */ import_jsx_runtime.jsxs("span", { children: [
							"Best",
							" ",
							/* @__PURE__ */ import_jsx_runtime.jsx("strong", {
								className: "font-mono tabular-nums text-slate-900",
								children: stats.bestScore
							})
						] }),
						stats.bestWord && /* @__PURE__ */ import_jsx_runtime.jsxs(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ import_jsx_runtime.jsx("span", {
							"aria-hidden": "true",
							className: "text-slate-300",
							children: "·"
						}), /* @__PURE__ */ import_jsx_runtime.jsxs("span", { children: [
							"Top word",
							" ",
							/* @__PURE__ */ import_jsx_runtime.jsxs("strong", {
								className: "font-mono text-slate-900",
								children: [
									stats.bestWord,
									" (",
									stats.bestWordScore,
									")"
								]
							})
						] })] })
					]
				})
			]
		})
	});
	const isPlayerTurn = !isBotVsBot && game.status === "PLAYING" && game.turn === "you" && !isBotThinking;
	const activeDisplayRack = isBotVsBot ? game.turn === "you" ? game.playerRack : game.botRack : game.playerRack;
	return /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
		className: "max-w-5xl mx-auto px-2.5 sm:px-6 py-4 sm:py-6",
		children: [
			/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
				className: "flex flex-wrap items-center justify-between gap-3 mb-4",
				children: [/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
					className: "flex items-center gap-3 sm:gap-5",
					children: [
						/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
							className: `px-3 py-1.5 rounded-xl border transition-colors ${game.turn === "you" && game.status === "PLAYING" ? "bg-white border-blue-500 shadow-sm" : "bg-slate-100/80 border-transparent"}`,
							children: [/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
								className: "text-[11px] font-medium text-slate-500 leading-none mb-1 flex items-center gap-1.5",
								children: [/* @__PURE__ */ import_jsx_runtime.jsx("span", { children: sideALabel }), isBotVsBot && isBotThinking && game.turn === "you" && /* @__PURE__ */ import_jsx_runtime.jsx(LoaderCircle, { className: "w-3 h-3 animate-spin text-blue-600" })]
							}), /* @__PURE__ */ import_jsx_runtime.jsx("div", {
								className: "font-mono tabular-nums text-xl font-bold text-slate-900 leading-none",
								children: game.playerScore
							})]
						}),
						/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
							className: `px-3 py-1.5 rounded-xl border transition-colors ${game.turn === "bot" && game.status === "PLAYING" ? "bg-white border-emerald-500 shadow-sm" : "bg-slate-100/80 border-transparent"}`,
							children: [/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
								className: "text-[11px] font-medium text-slate-500 leading-none mb-1 flex items-center gap-1.5",
								children: [/* @__PURE__ */ import_jsx_runtime.jsx("span", { children: sideBLabel }), isBotThinking && game.turn === "bot" && /* @__PURE__ */ import_jsx_runtime.jsx(LoaderCircle, { className: "w-3 h-3 animate-spin text-emerald-600" })]
							}), /* @__PURE__ */ import_jsx_runtime.jsx("div", {
								className: "font-mono tabular-nums text-xl font-bold text-slate-900 leading-none",
								children: game.botScore
							})]
						}),
						/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
							className: "text-xs text-slate-500 space-y-0.5",
							children: [/* @__PURE__ */ import_jsx_runtime.jsxs("div", { children: [
								"Bag",
								" ",
								/* @__PURE__ */ import_jsx_runtime.jsx("span", {
									className: "font-mono tabular-nums font-semibold text-slate-900",
									children: game.bag.length
								})
							] }), /* @__PURE__ */ import_jsx_runtime.jsx("div", {
								className: "capitalize",
								children: isBotVsBot ? `${botDiffA} vs ${game.difficulty}` : game.difficulty
							})]
						})
					]
				}), /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
					className: "flex items-center gap-1.5",
					children: [
						/* @__PURE__ */ import_jsx_runtime.jsx("button", {
							type: "button",
							onClick: () => setZoomed((z) => !z),
							"aria-label": zoomed ? "Fit board" : "Zoom board",
							className: "sm:hidden btn-3d-secondary min-w-[40px] min-h-[40px] flex items-center justify-center rounded-xl",
							children: zoomed ? /* @__PURE__ */ import_jsx_runtime.jsx(ZoomOut, { className: "w-4 h-4" }) : /* @__PURE__ */ import_jsx_runtime.jsx(ZoomIn, { className: "w-4 h-4" })
						}),
						/* @__PURE__ */ import_jsx_runtime.jsx("button", {
							type: "button",
							onClick: () => setMuted((m) => !m),
							"aria-label": muted ? "Unmute sounds" : "Mute sounds",
							className: "btn-3d-secondary min-w-[40px] min-h-[40px] flex items-center justify-center rounded-xl",
							children: muted ? /* @__PURE__ */ import_jsx_runtime.jsx(VolumeX, { className: "w-4 h-4 text-slate-400" }) : /* @__PURE__ */ import_jsx_runtime.jsx(Volume2, { className: "w-4 h-4" })
						}),
						confirmNewGame ? /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
							className: "flex items-center gap-1.5",
							children: [/* @__PURE__ */ import_jsx_runtime.jsx("button", {
								type: "button",
								onClick: () => handleStartNewGame(),
								className: "btn-3d-danger min-h-[40px] px-3 text-xs font-semibold rounded-xl whitespace-nowrap",
								children: "Confirm"
							}), /* @__PURE__ */ import_jsx_runtime.jsx("button", {
								type: "button",
								onClick: () => setConfirmNewGame(false),
								className: "min-h-[40px] px-2 text-xs font-medium text-slate-500 hover:text-slate-900",
								children: "Cancel"
							})]
						}) : /* @__PURE__ */ import_jsx_runtime.jsx("button", {
							type: "button",
							onClick: () => setConfirmNewGame(true),
							className: "btn-3d-secondary min-h-[40px] px-3.5 text-xs font-semibold rounded-xl whitespace-nowrap",
							children: "New"
						})
					]
				})]
			}),
			/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
				className: "grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_272px] gap-5 items-start",
				children: [/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
					className: "space-y-3 min-w-0",
					children: [
						/* @__PURE__ */ import_jsx_runtime.jsx("div", {
							className: `${zoomed ? "overflow-x-auto pb-2" : ""}`,
							children: /* @__PURE__ */ import_jsx_runtime.jsx("div", {
								className: `scrabble-frame rounded-2xl p-1.5 sm:p-2.5 mx-auto ${zoomed ? "w-[600px]" : "w-full max-w-[590px]"}`,
								children: /* @__PURE__ */ import_jsx_runtime.jsx("div", {
									className: "scrabble-grid-surface grid gap-[1px] sm:gap-[2px] p-[2px] sm:p-[3px] rounded-lg aspect-square select-none",
									style: { gridTemplateColumns: "repeat(15, minmax(0, 1fr))" },
									children: game.board.map((row, r) => row.map((cell, c) => {
										const bonus = BOARD_BONUS[r][c];
										const isSelectedCell = selected?.type === "board" && selected.r === r && selected.c === c;
										const tile = cell.tile;
										const isPending = Boolean(tile && !cell.locked);
										return /* @__PURE__ */ import_jsx_runtime.jsx("button", {
											type: "button",
											onClick: () => handleCellClick(r, c),
											onDragOver: (e) => {
												if (!tile && isPlayerTurn) e.preventDefault();
											},
											onDrop: (e) => handleCellDrop(e, r, c),
											draggable: isPending && isPlayerTurn,
											onDragStart: (e) => {
												if (isPending && tile) handleDragStart(e, {
													type: "board",
													r,
													c,
													tileId: tile.id
												});
											},
											"aria-label": `Row ${r + 1} Column ${c + 1}${tile ? ` ${tile.letter}` : bonus ? ` ${bonus}` : ""}`,
											className: `relative aspect-square w-full h-full rounded-[2px] sm:rounded-[3px] flex items-center justify-center overflow-hidden transition-transform focus-visible:outline-2 focus-visible:outline-blue-600 focus-visible:z-10 ${tile ? `scrabble-tile-wood ${isPending ? "scrabble-tile-pending z-10" : cell.isLastBotMove ? "scrabble-tile-bot-last" : cell.isLastPlayerMove && isBotVsBot ? "scrabble-tile-player-last" : ""} ${isSelectedCell ? "ring-2 ring-blue-600 -translate-y-[1px] z-20" : ""}` : `${bonusSquareClass(bonus)} ${selected && isPlayerTurn ? "hover:brightness-95 cursor-pointer" : ""}`}`,
											children: tile ? /* @__PURE__ */ import_jsx_runtime.jsxs(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ import_jsx_runtime.jsx("span", {
												className: `font-serif font-bold leading-none ${zoomed ? "text-[17px]" : "text-[10px] sm:text-[15px] md:text-[17px]"} ${tile.isBlank ? "text-slate-700 underline decoration-dotted decoration-slate-400 underline-offset-2" : ""}`,
												children: tile.letter || "?"
											}), !tile.isBlank && /* @__PURE__ */ import_jsx_runtime.jsx("span", {
												className: `absolute bottom-[1px] right-[1px] sm:bottom-[2px] sm:right-[2px] font-bold leading-none opacity-80 ${zoomed ? "text-[8px]" : "text-[5.5px] sm:text-[7.5px]"}`,
												children: tile.points
											})] }) : bonus === "ST" ? /* @__PURE__ */ import_jsx_runtime.jsx(Star, { className: "w-2.5 h-2.5 sm:w-4 sm:h-4 fill-current" }) : bonus ? /* @__PURE__ */ import_jsx_runtime.jsx("span", {
												className: `font-bold tracking-tight leading-none ${zoomed ? "text-[9px]" : "text-[5.5px] sm:text-[8px]"}`,
												children: getBonusLabel(bonus)
											}) : null
										}, `${r}-${c}`);
									}))
								})
							})
						}),
						/* @__PURE__ */ import_jsx_runtime.jsx("div", {
							className: "min-h-[26px] max-w-[590px] mx-auto px-1 flex items-center justify-between gap-2 text-xs",
							children: dictLoading ? /* @__PURE__ */ import_jsx_runtime.jsxs("span", {
								className: "text-slate-500 inline-flex items-center gap-1.5",
								children: [/* @__PURE__ */ import_jsx_runtime.jsx(LoaderCircle, { className: "w-3.5 h-3.5 animate-spin" }), "Loading offline dictionary..."]
							}) : notice ? /* @__PURE__ */ import_jsx_runtime.jsx("span", {
								className: "font-medium text-rose-700",
								children: notice
							}) : movePreview ? movePreview.valid ? /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
								className: "flex items-center gap-2 text-emerald-700 font-semibold",
								children: [
									/* @__PURE__ */ import_jsx_runtime.jsx("span", { children: movePreview.words.map((w) => w.word).join(", ") }),
									/* @__PURE__ */ import_jsx_runtime.jsx("span", {
										"aria-hidden": "true",
										className: "text-slate-300",
										children: "·"
									}),
									/* @__PURE__ */ import_jsx_runtime.jsxs("span", {
										className: "font-mono tabular-nums",
										children: [
											"+",
											movePreview.score,
											movePreview.isBingo ? " (Bingo)" : ""
										]
									})
								]
							}) : /* @__PURE__ */ import_jsx_runtime.jsx("span", {
								className: "font-medium text-amber-700",
								children: movePreview.error
							}) : isBotVsBot ? /* @__PURE__ */ import_jsx_runtime.jsx("span", {
								className: `font-medium ${game.turn === "you" ? "text-blue-700" : "text-emerald-700"}`,
								children: bvbPaused ? `Paused · ${game.turn === "you" ? "Bot A" : "Bot B"} next` : `${game.turn === "you" ? "Bot A" : "Bot B"} thinking...`
							}) : isBotThinking ? /* @__PURE__ */ import_jsx_runtime.jsx("span", {
								className: "text-emerald-700 font-medium",
								children: "Bot is choosing a word..."
							}) : game.turn === "you" && game.status === "PLAYING" ? /* @__PURE__ */ import_jsx_runtime.jsx("span", {
								className: "text-slate-400",
								children: selected ? "Tap a board square to place" : "Tap a tile to place"
							}) : null
						}),
						/* @__PURE__ */ import_jsx_runtime.jsx("div", {
							onDragOver: (e) => {
								if (isPlayerTurn) e.preventDefault();
							},
							onDrop: handleRackDrop,
							className: "scrabble-tile-rack-wood max-w-[590px] mx-auto rounded-2xl px-2.5 sm:px-4 py-2.5 sm:py-3 flex items-center justify-center gap-1.5 sm:gap-2.5 min-h-[64px] sm:min-h-[76px]",
							children: activeDisplayRack.length === 0 ? /* @__PURE__ */ import_jsx_runtime.jsx("span", {
								className: "text-xs text-amber-100/60",
								children: pendingCount > 0 ? "All tiles placed on board" : "Empty rack"
							}) : activeDisplayRack.map((tile) => {
								const isSelected = !isBotVsBot && selected?.type === "rack" && selected.tileId === tile.id;
								return /* @__PURE__ */ import_jsx_runtime.jsxs("button", {
									type: "button",
									disabled: !isPlayerTurn,
									draggable: isPlayerTurn,
									onDragStart: (e) => handleDragStart(e, {
										type: "rack",
										tileId: tile.id
									}),
									onClick: () => handleRackTileClick(tile),
									"aria-label": tile.isBlank ? "Blank tile, 0 points" : `${tile.letter}, ${tile.points} points`,
									className: `scrabble-tile-wood relative w-11 h-12 sm:w-13 sm:h-14 rounded-lg flex items-center justify-center select-none ${isPlayerTurn ? "cursor-pointer hover:-translate-y-0.5" : "cursor-default opacity-95"} ${isSelected ? "-translate-y-2 ring-2 ring-blue-500 shadow-lg" : ""}`,
									children: [/* @__PURE__ */ import_jsx_runtime.jsx("span", {
										className: "font-serif text-xl sm:text-2xl font-bold leading-none",
										children: tile.isBlank ? "" : tile.letter
									}), /* @__PURE__ */ import_jsx_runtime.jsx("span", {
										className: "absolute bottom-1 right-1.5 text-[10px] font-bold leading-none opacity-80",
										children: tile.isBlank ? "★" : tile.points
									})]
								}, tile.id);
							})
						}),
						isBotVsBot ? /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
							className: "max-w-[590px] mx-auto grid grid-cols-3 gap-2",
							children: [
								/* @__PURE__ */ import_jsx_runtime.jsxs("button", {
									type: "button",
									onClick: () => setBvbPaused((p) => !p),
									disabled: game.status !== "PLAYING",
									className: `${bvbPaused ? "btn-3d-primary" : "btn-3d-secondary"} min-h-[44px] px-3 text-xs font-semibold rounded-xl flex items-center justify-center gap-1.5 whitespace-nowrap`,
									children: [bvbPaused ? /* @__PURE__ */ import_jsx_runtime.jsx(Play, { className: "w-3.5 h-3.5" }) : /* @__PURE__ */ import_jsx_runtime.jsx(Pause, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ import_jsx_runtime.jsx("span", { children: bvbPaused ? "Resume" : "Pause" })]
								}),
								/* @__PURE__ */ import_jsx_runtime.jsxs("button", {
									type: "button",
									onClick: handleStepBotVsBot,
									disabled: game.status !== "PLAYING" || !bvbPaused || !dictionary,
									className: "btn-3d-secondary min-h-[44px] px-3 text-xs font-semibold rounded-xl flex items-center justify-center gap-1.5 whitespace-nowrap",
									children: [/* @__PURE__ */ import_jsx_runtime.jsx(SkipForward, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ import_jsx_runtime.jsx("span", { children: "Step" })]
								}),
								/* @__PURE__ */ import_jsx_runtime.jsxs("button", {
									type: "button",
									onClick: () => setBvbSpeed((s) => s === "slow" ? "normal" : s === "normal" ? "fast" : "slow"),
									className: "btn-3d-secondary min-h-[44px] px-3 text-xs font-semibold rounded-xl flex items-center justify-center capitalize whitespace-nowrap",
									children: ["Speed: ", bvbSpeed]
								})
							]
						}) : /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
							className: "max-w-[590px] mx-auto grid grid-cols-5 gap-1.5 sm:gap-2",
							children: [
								/* @__PURE__ */ import_jsx_runtime.jsxs("button", {
									type: "button",
									onClick: recallPendingTiles,
									disabled: !isPlayerTurn || pendingCount === 0,
									className: "btn-3d-secondary min-h-[44px] px-2 text-xs font-semibold rounded-xl flex flex-col sm:flex-row items-center justify-center gap-1 whitespace-nowrap",
									children: [/* @__PURE__ */ import_jsx_runtime.jsx(RotateCcw, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ import_jsx_runtime.jsx("span", {
										className: "hidden sm:inline",
										children: "Recall"
									})]
								}),
								/* @__PURE__ */ import_jsx_runtime.jsxs("button", {
									type: "button",
									onClick: handleShuffleRack,
									disabled: !isPlayerTurn || game.playerRack.length < 2,
									className: "btn-3d-secondary min-h-[44px] px-2 text-xs font-semibold rounded-xl flex flex-col sm:flex-row items-center justify-center gap-1 whitespace-nowrap",
									children: [/* @__PURE__ */ import_jsx_runtime.jsx(Shuffle, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ import_jsx_runtime.jsx("span", {
										className: "hidden sm:inline",
										children: "Shuffle"
									})]
								}),
								/* @__PURE__ */ import_jsx_runtime.jsxs("button", {
									type: "button",
									onClick: () => {
										setExchangeIds(/* @__PURE__ */ new Set());
										setExchangeOpen(true);
									},
									disabled: !isPlayerTurn || game.bag.length < 7,
									className: "btn-3d-secondary min-h-[44px] px-2 text-xs font-semibold rounded-xl flex flex-col sm:flex-row items-center justify-center gap-1 whitespace-nowrap",
									children: [/* @__PURE__ */ import_jsx_runtime.jsx(ArrowLeftRight, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ import_jsx_runtime.jsx("span", {
										className: "hidden sm:inline",
										children: "Swap"
									})]
								}),
								/* @__PURE__ */ import_jsx_runtime.jsx("button", {
									type: "button",
									onClick: handlePassTurn,
									disabled: !isPlayerTurn,
									className: "btn-3d-secondary min-h-[44px] px-2 text-xs font-semibold rounded-xl flex items-center justify-center whitespace-nowrap",
									children: "Pass"
								}),
								/* @__PURE__ */ import_jsx_runtime.jsx("button", {
									type: "button",
									onClick: handlePlayWord,
									disabled: !isPlayerTurn || !dictionary || pendingCount === 0,
									className: "btn-3d-primary min-h-[44px] px-2.5 text-xs font-semibold rounded-xl flex items-center justify-center gap-1 whitespace-nowrap",
									children: /* @__PURE__ */ import_jsx_runtime.jsx("span", { children: movePreview?.valid ? `Play +${movePreview.score}` : "Play" })
								})
							]
						})
					]
				}), /* @__PURE__ */ import_jsx_runtime.jsxs("aside", {
					className: "space-y-4",
					children: [/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
						className: "bg-white border border-slate-200/80 rounded-2xl p-4 space-y-3",
						children: [
							/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
								className: "flex items-center justify-between",
								children: [/* @__PURE__ */ import_jsx_runtime.jsx("h2", {
									className: "text-xs font-semibold text-slate-900",
									children: "Mode"
								}), /* @__PURE__ */ import_jsx_runtime.jsx("span", {
									className: "text-[11px] font-mono text-slate-400",
									children: dictionary ? `${Math.round(dictionary.size / 1e3)}k words` : "..."
								})]
							}),
							/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
								className: "grid grid-cols-2 gap-1 p-1 bg-slate-100 rounded-xl",
								children: [/* @__PURE__ */ import_jsx_runtime.jsx("button", {
									type: "button",
									onClick: () => handleStartNewGame(game.difficulty, "pvb", botDiffA),
									className: `min-h-[34px] text-xs font-semibold rounded-lg transition-colors ${activeMode === "pvb" ? "bg-white text-slate-900 shadow-sm" : "text-slate-500 hover:text-slate-900"}`,
									children: "You vs Bot"
								}), /* @__PURE__ */ import_jsx_runtime.jsx("button", {
									type: "button",
									onClick: () => handleStartNewGame(game.difficulty, "bvb", botDiffA),
									className: `min-h-[34px] text-xs font-semibold rounded-lg transition-colors ${activeMode === "bvb" ? "bg-white text-slate-900 shadow-sm" : "text-slate-500 hover:text-slate-900"}`,
									children: "Bot vs Bot"
								})]
							}),
							isBotVsBot && /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
								className: "space-y-1.5",
								children: [/* @__PURE__ */ import_jsx_runtime.jsx("p", {
									className: "text-[11px] font-medium text-blue-700",
									children: "Bot A"
								}), /* @__PURE__ */ import_jsx_runtime.jsx("div", {
									className: "grid grid-cols-3 gap-1 p-1 bg-slate-100 rounded-xl",
									children: [
										"easy",
										"medium",
										"hard"
									].map((level) => /* @__PURE__ */ import_jsx_runtime.jsx("button", {
										type: "button",
										onClick: () => handleChangeBotDifficultyA(level),
										className: `min-h-[32px] text-xs font-semibold capitalize rounded-lg transition-colors ${botDiffA === level ? "bg-white text-slate-900 shadow-sm" : "text-slate-500 hover:text-slate-900"}`,
										children: level
									}, level))
								})]
							}),
							/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
								className: "space-y-1.5",
								children: [/* @__PURE__ */ import_jsx_runtime.jsx("p", {
									className: `text-[11px] font-medium ${isBotVsBot ? "text-emerald-700" : "text-slate-500"}`,
									children: isBotVsBot ? "Bot B" : "Bot Level"
								}), /* @__PURE__ */ import_jsx_runtime.jsx("div", {
									className: "grid grid-cols-3 gap-1 p-1 bg-slate-100 rounded-xl",
									children: [
										"easy",
										"medium",
										"hard"
									].map((level) => /* @__PURE__ */ import_jsx_runtime.jsx("button", {
										type: "button",
										onClick: () => handleChangeDifficulty(level),
										className: `min-h-[32px] text-xs font-semibold capitalize rounded-lg transition-colors ${game.difficulty === level ? "bg-white text-slate-900 shadow-sm" : "text-slate-500 hover:text-slate-900"}`,
										children: level
									}, level))
								})]
							})
						]
					}), /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
						className: "bg-white border border-slate-200/80 rounded-2xl p-4 space-y-2.5",
						children: [/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
							className: "flex items-center justify-between",
							children: [/* @__PURE__ */ import_jsx_runtime.jsx("h2", {
								className: "text-xs font-semibold text-slate-900",
								children: "Moves"
							}), /* @__PURE__ */ import_jsx_runtime.jsx("span", {
								className: "text-[11px] font-mono tabular-nums text-slate-400",
								children: game.history.length
							})]
						}), game.history.length === 0 ? /* @__PURE__ */ import_jsx_runtime.jsx("p", {
							className: "text-xs text-slate-400 py-3",
							children: "No moves yet."
						}) : /* @__PURE__ */ import_jsx_runtime.jsx("ul", {
							className: "divide-y divide-slate-100 max-h-64 lg:max-h-[360px] overflow-y-auto pr-1 text-xs",
							children: game.history.map((m) => /* @__PURE__ */ import_jsx_runtime.jsxs("li", {
								className: "py-2 flex items-center justify-between gap-2",
								children: [/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
									className: "min-w-0 truncate",
									children: [
										/* @__PURE__ */ import_jsx_runtime.jsx("span", {
											className: `font-semibold ${m.player === "you" ? "text-blue-700" : "text-emerald-700"}`,
											children: m.player === "you" ? sideALabel : sideBLabel
										}),
										/* @__PURE__ */ import_jsx_runtime.jsx("span", {
											"aria-hidden": "true",
											className: "mx-1.5 text-slate-300",
											children: "·"
										}),
										/* @__PURE__ */ import_jsx_runtime.jsx("span", {
											className: "text-slate-800 font-medium",
											children: m.type === "play" ? m.word : m.type === "exchange" ? `Swapped ${m.exchangedCount}` : "Passed"
										}),
										m.extraWords && m.extraWords.length > 0 && /* @__PURE__ */ import_jsx_runtime.jsxs("span", {
											className: "text-slate-400 ml-1",
											children: [
												"(+",
												m.extraWords.length,
												")"
											]
										})
									]
								}), m.type === "play" && /* @__PURE__ */ import_jsx_runtime.jsxs("span", {
									className: "font-mono tabular-nums font-semibold text-slate-900 shrink-0",
									children: ["+", m.score]
								})]
							}, m.id))
						})]
					})]
				})]
			}),
			blankModal && /* @__PURE__ */ import_jsx_runtime.jsx("div", {
				className: "fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-[2px]",
				role: "dialog",
				"aria-modal": "true",
				"aria-label": "Choose letter for blank tile",
				children: /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
					className: "bg-white border border-slate-200 rounded-2xl w-full max-w-sm p-5 shadow-2xl space-y-4",
					children: [/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
						className: "flex items-center justify-between",
						children: [/* @__PURE__ */ import_jsx_runtime.jsx("h3", {
							className: "text-sm font-semibold text-slate-900",
							children: "Blank Tile Letter"
						}), /* @__PURE__ */ import_jsx_runtime.jsx("button", {
							type: "button",
							onClick: () => setBlankModal(null),
							"aria-label": "Cancel",
							className: "p-1.5 rounded-lg text-slate-400 hover:text-slate-900",
							children: /* @__PURE__ */ import_jsx_runtime.jsx(X, { className: "w-4 h-4" })
						})]
					}), /* @__PURE__ */ import_jsx_runtime.jsx("div", {
						className: "grid grid-cols-6 gap-1.5",
						children: ALPHABET.map((letter) => /* @__PURE__ */ import_jsx_runtime.jsx("button", {
							type: "button",
							onClick: () => {
								const { from, targetR, targetC } = blankModal;
								setBlankModal(null);
								placeTileAt(from, targetR, targetC, letter);
							},
							className: "scrabble-tile-wood min-h-[42px] rounded-lg font-serif text-base font-bold hover:-translate-y-0.5",
							children: letter
						}, letter))
					})]
				})
			}),
			exchangeOpen && /* @__PURE__ */ import_jsx_runtime.jsx("div", {
				className: "fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-[2px]",
				role: "dialog",
				"aria-modal": "true",
				"aria-label": "Swap tiles",
				children: /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
					className: "bg-white border border-slate-200 rounded-2xl w-full max-w-sm p-5 shadow-2xl space-y-4",
					children: [
						/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
							className: "flex items-center justify-between",
							children: [/* @__PURE__ */ import_jsx_runtime.jsx("h3", {
								className: "text-sm font-semibold text-slate-900",
								children: "Swap Tiles"
							}), /* @__PURE__ */ import_jsx_runtime.jsx("button", {
								type: "button",
								onClick: () => setExchangeOpen(false),
								"aria-label": "Close",
								className: "p-1.5 rounded-lg text-slate-400 hover:text-slate-900",
								children: /* @__PURE__ */ import_jsx_runtime.jsx(X, { className: "w-4 h-4" })
							})]
						}),
						/* @__PURE__ */ import_jsx_runtime.jsx("div", {
							className: "flex flex-wrap items-center justify-center gap-2 py-2",
							children: game.playerRack.map((tile) => {
								const picked = exchangeIds.has(tile.id);
								return /* @__PURE__ */ import_jsx_runtime.jsxs("button", {
									type: "button",
									onClick: () => {
										setExchangeIds((prev) => {
											const next = new Set(prev);
											if (next.has(tile.id)) next.delete(tile.id);
											else next.add(tile.id);
											return next;
										});
									},
									className: `scrabble-tile-wood relative w-11 h-12 rounded-lg flex items-center justify-center ${picked ? "ring-2 ring-blue-600 -translate-y-1" : "opacity-80"}`,
									children: [
										/* @__PURE__ */ import_jsx_runtime.jsx("span", {
											className: "font-serif text-lg font-bold",
											children: tile.isBlank ? "" : tile.letter
										}),
										/* @__PURE__ */ import_jsx_runtime.jsx("span", {
											className: "absolute bottom-0.5 right-1 text-[9px] font-bold opacity-80",
											children: tile.isBlank ? "★" : tile.points
										}),
										picked && /* @__PURE__ */ import_jsx_runtime.jsx("span", {
											className: "absolute -top-1.5 -right-1.5 w-4 h-4 rounded-full bg-blue-600 text-white flex items-center justify-center",
											children: /* @__PURE__ */ import_jsx_runtime.jsx(Check, { className: "w-2.5 h-2.5" })
										})
									]
								}, tile.id);
							})
						}),
						/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
							className: "flex items-center justify-end gap-2 pt-2",
							children: [/* @__PURE__ */ import_jsx_runtime.jsx("button", {
								type: "button",
								onClick: () => setExchangeOpen(false),
								className: "min-h-[40px] px-4 text-xs font-semibold text-slate-600 hover:text-slate-900",
								children: "Cancel"
							}), /* @__PURE__ */ import_jsx_runtime.jsxs("button", {
								type: "button",
								onClick: handleConfirmExchange,
								disabled: exchangeIds.size === 0,
								className: "btn-3d-primary min-h-[40px] px-5 text-xs font-semibold rounded-xl",
								children: ["Swap ", exchangeIds.size]
							})]
						})
					]
				})
			}),
			game.status === "GAME_OVER" && /* @__PURE__ */ import_jsx_runtime.jsx("div", {
				className: "fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/45 backdrop-blur-[2px]",
				role: "dialog",
				"aria-modal": "true",
				"aria-label": "Game Over",
				children: /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
					className: "bg-white border border-slate-200 rounded-3xl w-full max-w-sm p-6 shadow-2xl space-y-5 text-center",
					children: [
						/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
							className: "space-y-1",
							children: [/* @__PURE__ */ import_jsx_runtime.jsx("h2", {
								className: "text-xl font-bold text-slate-900",
								children: game.winner === "you" ? isBotVsBot ? "Bot A Won" : "You Won" : game.winner === "bot" ? isBotVsBot ? "Bot B Won" : "Bot Won" : "Draw"
							}), /* @__PURE__ */ import_jsx_runtime.jsx("p", {
								className: "text-xs text-slate-500",
								children: game.endReason === "out" ? "All tiles played" : "Consecutive passes"
							})]
						}),
						/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
							className: "grid grid-cols-2 gap-3 py-3 border-y border-slate-100",
							children: [/* @__PURE__ */ import_jsx_runtime.jsxs("div", { children: [/* @__PURE__ */ import_jsx_runtime.jsx("div", {
								className: "text-xs text-slate-500",
								children: sideALabel
							}), /* @__PURE__ */ import_jsx_runtime.jsx("div", {
								className: "font-mono tabular-nums text-2xl font-bold text-slate-900 mt-0.5",
								children: game.playerScore
							})] }), /* @__PURE__ */ import_jsx_runtime.jsxs("div", { children: [/* @__PURE__ */ import_jsx_runtime.jsx("div", {
								className: "text-xs text-slate-500",
								children: sideBLabel
							}), /* @__PURE__ */ import_jsx_runtime.jsx("div", {
								className: "font-mono tabular-nums text-2xl font-bold text-slate-900 mt-0.5",
								children: game.botScore
							})] })]
						}),
						/* @__PURE__ */ import_jsx_runtime.jsx("button", {
							type: "button",
							onClick: () => handleStartNewGame(),
							className: "btn-3d-primary w-full min-h-[46px] text-sm font-semibold rounded-xl",
							children: isBotVsBot ? "Watch Again" : "Play Again"
						})
					]
				})
			})
		]
	});
};
export { ScrabbleGame };
