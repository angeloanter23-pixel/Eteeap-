import JSZip from 'jszip';
import { QACategory } from '../types/interview';

export interface DocxParsedCard {
  question: string;
  answer: string;
  category: QACategory;
}

export interface OfflineDocxResult {
  rawText: string;
  cards: DocxParsedCard[];
}

const MAX_DOCX_BYTES = 10 * 1024 * 1024;

function extractParagraphText(paragraphEl: Element): string {
  const parts: string[] = [];

  const walk = (node: Node) => {
    if (node.nodeType !== Node.ELEMENT_NODE) return;
    const el = node as Element;
    const name = el.localName;

    if (name === 't' || name === 'delText' || name === 'instrText') {
      if (name === 't') {
        parts.push(el.textContent || '');
      }
      return;
    }

    if (name === 'br' || name === 'cr') {
      parts.push('\n');
      return;
    }

    if (name === 'tab') {
      parts.push(' ');
      return;
    }

    for (let i = 0; i < el.childNodes.length; i++) {
      walk(el.childNodes[i]);
    }
  };

  walk(paragraphEl);
  return parts.join('');
}

function collectDocxLines(xmlString: string): string[] {
  const parser = new DOMParser();
  const doc = parser.parseFromString(xmlString, 'application/xml');
  const parseError = doc.getElementsByTagName('parsererror')[0];
  if (parseError) {
    throw new Error('Could not read the Word document XML.');
  }

  const lines: string[] = [];
  const allElements = doc.getElementsByTagName('*');

  for (let i = 0; i < allElements.length; i++) {
    const el = allElements[i];
    if (el.localName === 'p') {
      const text = extractParagraphText(el);
      const splitLines = text.split('\n');
      for (const line of splitLines) {
        const cleaned = line.replace(/\u00A0/g, ' ').trim();
        if (cleaned) {
          lines.push(cleaned);
        }
      }
    }
  }

  return lines;
}

/**
 * Strictly parses Q: / A: formatted lines extracted from a .docx document offline.
 * Supports:
 * - Q: ... / A: ...
 * - Q1: ... / A1: ... or 1. Q: ... / A: ...
 * - Question: ... / Answer: ...
 * - Inline "Q: ... A: ..." on a single line
 * - Multi-paragraph questions or answers until the next Q:/A: marker
 */
export function parseDocxQALines(lines: string[], defaultCategory: QACategory): DocxParsedCard[] {
  const qPrefixRe = /^(?:\d+[.)]\s*)?(?:Q(?:uestion)?)\s*\d*\s*[:.\-：]\s*(.*)$/i;
  const aPrefixRe = /^(?:A(?:nswer)?)\s*\d*\s*[:.\-：]\s*(.*)$/i;
  const inlineQaRe = /^(?:\d+[.)]\s*)?(?:Q(?:uestion)?)\s*\d*\s*[:.\-：]\s*(.+?)\s+(?:A(?:nswer)?)\s*\d*\s*[:.\-：]\s*(.+)$/i;

  const cards: DocxParsedCard[] = [];
  let currentQuestion: string[] = [];
  let currentAnswer: string[] = [];
  let mode: 'none' | 'q' | 'a' = 'none';

  const flushCard = () => {
    const q = currentQuestion.join(' ').replace(/\s+/g, ' ').trim();
    const a = currentAnswer.join(' ').replace(/\s+/g, ' ').trim();
    if (q && a) {
      cards.push({ question: q, answer: a, category: defaultCategory });
    }
    currentQuestion = [];
    currentAnswer = [];
  };

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) continue;

    const inlineMatch = line.match(inlineQaRe);
    if (inlineMatch) {
      flushCard();
      const q = inlineMatch[1].trim();
      const a = inlineMatch[2].trim();
      if (q && a) {
        cards.push({ question: q, answer: a, category: defaultCategory });
      }
      mode = 'none';
      continue;
    }

    const qMatch = line.match(qPrefixRe);
    if (qMatch) {
      flushCard();
      if (qMatch[1].trim()) {
        currentQuestion.push(qMatch[1].trim());
      }
      mode = 'q';
      continue;
    }

    const aMatch = line.match(aPrefixRe);
    if (aMatch) {
      if (mode === 'none' && currentQuestion.length === 0) {
        continue;
      }
      if (aMatch[1].trim()) {
        currentAnswer.push(aMatch[1].trim());
      }
      mode = 'a';
      continue;
    }

    if (mode === 'q') {
      currentQuestion.push(line);
    } else if (mode === 'a') {
      currentAnswer.push(line);
    }
  }

  flushCard();
  return cards;
}

export async function parseDocxOffline(
  file: File,
  defaultCategory: QACategory = 'Custom'
): Promise<OfflineDocxResult> {
  if (!file.name.toLowerCase().endsWith('.docx')) {
    throw new Error('Select a .docx Word document.');
  }

  if (file.size > MAX_DOCX_BYTES) {
    throw new Error('DOCX file must be smaller than 10 MB.');
  }

  const buffer = await file.arrayBuffer();
  const headerBytes = new Uint8Array(buffer.slice(0, 2));
  if (headerBytes[0] !== 0x50 || headerBytes[1] !== 0x4b) {
    throw new Error('Invalid .docx archive.');
  }

  const zip = await JSZip.loadAsync(buffer);
  const documentXmlFile = zip.file('word/document.xml');
  if (!documentXmlFile) {
    throw new Error('Missing document content inside .docx file.');
  }

  const xmlText = await documentXmlFile.async('text');
  const lines = collectDocxLines(xmlText);
  const rawText = lines.join('\n');
  const cards = parseDocxQALines(lines, defaultCategory);

  return { rawText, cards };
}
