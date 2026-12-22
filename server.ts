import 'dotenv/config';
import express from 'express';
import type { NextFunction, Request, Response } from 'express';
import fs from 'node:fs';
import path from 'node:path';
import mammoth from 'mammoth';
import JSZip from 'jszip';
import { GoogleGenAI } from '@google/genai';

const PORT = Number(process.env.PORT || 3000);
const ROOT_DIR = import.meta.dirname;
const DIST_DIR = path.resolve(ROOT_DIR, 'dist');
const VALID_CATEGORIES = ['Behavioral', 'Technical', 'Leadership', 'System Design', 'Custom'] as const;
type ValidCategory = (typeof VALID_CATEGORIES)[number];

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
});

function getAllowedOrigins(): Set<string> {
  const origins = new Set<string>([
    'https://localhost',
    'capacitor://localhost',
    'http://localhost',
    'http://localhost:3000',
    'http://127.0.0.1:3000',
  ]);
  const appUrl = process.env.APP_URL;
  if (appUrl && appUrl !== 'MY_APP_URL') {
    try {
      origins.add(new URL(appUrl).origin);
    } catch {
      // Ignore invalid APP_URL
    }
  }
  return origins;
}

function normalizeCategory(raw: unknown, fallback: ValidCategory): ValidCategory {
  if (typeof raw !== 'string') return fallback;
  const trimmed = raw.trim().toLowerCase();
  for (const cat of VALID_CATEGORIES) {
    if (cat.toLowerCase() === trimmed) return cat;
  }
  return fallback;
}

function readBuiltMeta(): { version: string; builtAt: number | null; hasOtaBundle: boolean } {
  const fallbackVersion = (process.env.VITE_APP_VERSION || '1.0.0').replace(/^v/i, '');
  const metaPath = path.resolve(DIST_DIR, 'cuetile-meta.json');
  const indexPath = path.resolve(DIST_DIR, 'index.html');
  const hasOtaBundle = fs.existsSync(indexPath);

  if (fs.existsSync(metaPath)) {
    try {
      const parsed = JSON.parse(fs.readFileSync(metaPath, 'utf8')) as {
        version?: string;
        builtAt?: number;
      };
      return {
        version: (parsed.version || fallbackVersion).replace(/^v/i, ''),
        builtAt: typeof parsed.builtAt === 'number' ? parsed.builtAt : null,
        hasOtaBundle,
      };
    } catch {
      // Fallback below
    }
  }

  return {
    version: fallbackVersion,
    builtAt: hasOtaBundle ? Math.floor(fs.statSync(indexPath).mtimeMs) : null,
    hasOtaBundle,
  };
}

let cachedOtaZip: { cacheKey: string; buffer: Buffer } | null = null;

async function buildDistZipBuffer(): Promise<Buffer> {
  const indexPath = path.resolve(DIST_DIR, 'index.html');
  const metaPath = path.resolve(DIST_DIR, 'cuetile-meta.json');
  const indexMtime = fs.statSync(indexPath).mtimeMs;
  const metaMtime = fs.existsSync(metaPath) ? fs.statSync(metaPath).mtimeMs : 0;
  const cacheKey = `${indexMtime}:${metaMtime}`;
  if (cachedOtaZip && cachedOtaZip.cacheKey === cacheKey) {
    return cachedOtaZip.buffer;
  }

  const zip = new JSZip();
  const walk = (currentDir: string) => {
    const entries = fs.readdirSync(currentDir, { withFileTypes: true });
    for (const entry of entries) {
      const fullPath = path.resolve(currentDir, entry.name);
      if (!fullPath.startsWith(DIST_DIR + path.sep)) continue;
      if (entry.isDirectory()) {
        walk(fullPath);
      } else if (entry.isFile()) {
        const relPath = path.relative(DIST_DIR, fullPath).split(path.sep).join('/');
        zip.file(relPath, fs.readFileSync(fullPath));
      }
    }
  };
  walk(DIST_DIR);

  const buffer = await zip.generateAsync({ type: 'nodebuffer', compression: 'DEFLATE' });
  cachedOtaZip = { cacheKey, buffer };
  return buffer;
}

async function startServer() {
  const app = express();
  const allowedOrigins = getAllowedOrigins();

  app.use('/api', (req: Request, res: Response, next: NextFunction) => {
    const origin = req.headers.origin;
    if (origin && allowedOrigins.has(origin)) {
      res.setHeader('Access-Control-Allow-Origin', origin);
      res.setHeader('Vary', 'Origin');
      res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
      res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
    }
    if (req.method === 'OPTIONS') {
      res.status(204).end();
      return;
    }
    next();
  });

  app.use('/api', express.json({ limit: '10mb' }));

  app.get('/api/app-meta', (_req: Request, res: Response) => {
    res.setHeader('Cache-Control', 'no-store');
    const meta = readBuiltMeta();
    res.json({
      version: meta.version,
      builtAt: meta.builtAt,
      hasOtaBundle: meta.hasOtaBundle,
      otaBundlePath: '/api/ota-bundle.zip',
      githubRepo: process.env.VITE_GITHUB_REPO || '',
    });
  });

  app.get('/api/ota-bundle.zip', async (_req: Request, res: Response) => {
    const indexPath = path.resolve(DIST_DIR, 'index.html');
    if (!fs.existsSync(indexPath)) {
      res.status(404).json({ error: 'Offline bundle not built yet.' });
      return;
    }
    try {
      const zipBuffer = await buildDistZipBuffer();
      res.setHeader('Content-Type', 'application/zip');
      res.setHeader('Content-Disposition', 'inline; filename="CueTile-web-bundle.zip"');
      res.setHeader('Cache-Control', 'no-store');
      res.send(zipBuffer);
    } catch {
      res.status(500).json({ error: 'Unable to package offline update bundle.' });
    }
  });

  app.post('/api/ai/docx-to-qa', async (req: Request, res: Response) => {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
      res.status(503).json({
        error: 'Gemini API key is not configured. Set GEMINI_API_KEY in Settings > Secrets.',
      });
      return;
    }

    const body = req.body as {
      fileName?: unknown;
      base64?: unknown;
      defaultCategory?: unknown;
      targetCount?: unknown;
    };

    const fileName = typeof body.fileName === 'string' ? body.fileName.trim() : '';
    if (!fileName.toLowerCase().endsWith('.docx')) {
      res.status(400).json({ error: 'Please select a valid .docx Word document.' });
      return;
    }

    if (typeof body.base64 !== 'string' || body.base64.trim().length === 0) {
      res.status(400).json({ error: 'Document payload is empty.' });
      return;
    }

    const cleanedBase64 = body.base64.includes(',') ? body.base64.split(',').pop() || '' : body.base64;
    const buffer = Buffer.from(cleanedBase64, 'base64');

    if (buffer.length === 0 || buffer.length > 8 * 1024 * 1024) {
      res.status(400).json({ error: 'DOCX file must be under 8 MB.' });
      return;
    }

    // Verify ZIP/DOCX PK header
    if (buffer.length < 4 || buffer[0] !== 0x50 || buffer[1] !== 0x4b) {
      res.status(400).json({ error: 'File does not appear to be a valid .docx archive.' });
      return;
    }

    const fallbackCategory: ValidCategory =
      typeof body.defaultCategory === 'string' && body.defaultCategory !== 'Auto'
        ? normalizeCategory(body.defaultCategory, 'Custom')
        : 'Custom';

    const requestedCount =
      typeof body.targetCount === 'number' && Number.isFinite(body.targetCount)
        ? Math.max(1, Math.min(25, Math.round(body.targetCount)))
        : null;

    let rawText = '';
    try {
      const result = await mammoth.extractRawText({ buffer });
      rawText = (result.value || '').trim();
    } catch {
      res.status(400).json({ error: 'Could not read text from this .docx file.' });
      return;
    }

    if (rawText.length < 12) {
      res.status(400).json({ error: 'No readable text found inside this .docx document.' });
      return;
    }

    const clippedText = rawText.slice(0, 45000);
    const countInstruction = requestedCount
      ? `Generate up to ${requestedCount} high-signal interview Q&A cards.`
      : 'Extract all explicit Q&A pairs, or generate 5 to 15 focused interview Q&A cards from the material.';

    const categoryInstruction =
      typeof body.defaultCategory === 'string' && body.defaultCategory !== 'Auto'
        ? `Use category "${fallbackCategory}" unless another category clearly fits.`
        : 'Classify each card into one of: Behavioral, Technical, Leadership, System Design, Custom.';

    try {
      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        store: false,
        system_instruction: [
          'You convert interview documents, notes, resumes, or Q&A sheets into practice Q&A cards for a word-tile rearrangement trainer.',
          'If the document already has Q&A pairs, extract and clean them cleanly while keeping answers natural and spoken.',
          'If the document contains notes, concepts, resume bullets, or job prep text, synthesize sharp interview questions with strong, concise answers.',
          'Keep every answer concise (roughly 12 to 42 words in one crisp paragraph) with clear punctuation so learners can rearrange its words cleanly.',
          'Include a brief 3 to 7 word cue in notes when helpful.',
          countInstruction,
          categoryInstruction,
        ].join(' '),
        input: `Source document (${fileName}):\n\n${clippedText}`,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              items: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    question: { type: 'string' },
                    answer: { type: 'string' },
                    category: { type: 'string' },
                    notes: { type: 'string' },
                  },
                  required: ['question', 'answer', 'category'],
                },
              },
            },
            required: ['items'],
          },
        },
      });

      const jsonText = interaction.output_text?.trim() || '{"items":[]}';
      const parsed = JSON.parse(jsonText) as {
        items?: Array<{
          question?: unknown;
          answer?: unknown;
          category?: unknown;
          notes?: unknown;
        }>;
      };

      const sanitized = (parsed.items || [])
        .map((entry) => {
          const question = typeof entry.question === 'string' ? entry.question.trim() : '';
          const answer = typeof entry.answer === 'string' ? entry.answer.trim().replace(/\s+/g, ' ') : '';
          const category = normalizeCategory(entry.category, fallbackCategory);
          const notes = typeof entry.notes === 'string' ? entry.notes.trim() : '';
          return {
            question,
            answer,
            category,
            ...(notes ? { notes } : {}),
          };
        })
        .filter((entry) => entry.question.length >= 4 && entry.answer.split(/\s+/).length >= 2);

      if (sanitized.length === 0) {
        res.status(422).json({ error: 'Could not extract any Q&A pairs from this document.' });
        return;
      }

      res.json({ items: sanitized });
    } catch (err) {
      const status = (err as { status?: number })?.status;
      const message = err instanceof Error ? err.message : 'AI processing failed.';
      if (status === 403 || status === 400 || message.includes('API_KEY_INVALID')) {
        res.status(403).json({
          error: 'Gemini API key rejected. Verify GEMINI_API_KEY in Settings > Secrets.',
        });
        return;
      }
      if (status === 429 || message.includes('RESOURCE_EXHAUSTED')) {
        res.status(429).json({
          error: 'AI quota limit reached. Try again shortly.',
        });
        return;
      }
      res.status(502).json({ error: 'Failed to generate Q&A from document. Please try again.' });
    }
  });

  const isProd = process.env.NODE_ENV === 'production';

  if (isProd) {
    app.use(express.static(DIST_DIR));
    app.get('/{*splat}', (_req: Request, res: Response) => {
      res.sendFile(path.resolve(DIST_DIR, 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`CueTile server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
