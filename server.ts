import 'dotenv/config';
import express from 'express';
import type { Request, Response } from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const IS_PROD = process.env.NODE_ENV === 'production';

const ALLOWED_FONTS = [
  'Sorts Mill Goudy',
  'Cormorant Garamond',
  'EB Garamond',
  'Libre Baskerville',
  'Playfair Display',
  'Cinzel',
  'Lora',
  'Merriweather',
  'Oswald',
  'DM Sans',
  'Plus Jakarta Sans',
  'JetBrains Mono',
] as const;

const ALLOWED_BORDERS = ['none', 'thin', 'double', 'ornate'] as const;
const ALLOWED_FLOURISHES = ['classic-cross', 'double-rule', 'minimal-line', 'none'] as const;
const ALLOWED_HEADER_STYLES = ['minimal', 'framed-banner', 'top-band'] as const;
const ALLOWED_DENSITIES = ['compact', 'standard', 'airy'] as const;

function sanitizeHex(val: unknown, fallback: string): string {
  if (typeof val !== 'string') return fallback;
  const trimmed = val.trim();
  if (/^#[0-9a-fA-F]{6}$/.test(trimmed)) return trimmed.toLowerCase();
  if (/^#[0-9a-fA-F]{3}$/.test(trimmed)) {
    const r = trimmed[1];
    const g = trimmed[2];
    const b = trimmed[3];
    return `#${r}${r}${g}${g}${b}${b}`.toLowerCase();
  }
  return fallback;
}

function clampNum(val: unknown, min: number, max: number, fallback: number): number {
  const n = typeof val === 'number' ? val : Number(val);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, Math.round(n)));
}

function pickEnum<T extends string>(val: unknown, allowed: readonly T[], fallback: T): T {
  if (typeof val === 'string' && (allowed as readonly string[]).includes(val)) {
    return val as T;
  }
  return fallback;
}

async function withRetry<T>(fn: () => Promise<T>, maxAttempts = 3): Promise<T> {
  let lastError: unknown;
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      return await fn();
    } catch (err) {
      lastError = err;
      const msg = err instanceof Error ? err.message : String(err);
      const isTransient = /429|503|502|timeout|ECONNRESET|ETIMEDOUT|RESOURCE_EXHAUSTED|UNAVAILABLE/i.test(
        msg,
      );
      if (!isTransient || attempt === maxAttempts) {
        throw err;
      }
      await new Promise((resolve) => setTimeout(resolve, 450 * attempt * attempt));
    }
  }
  throw lastError;
}

const WORKSPACE_DATA_DIR = path.resolve(__dirname, '.data');
const WORKSPACE_STORE_FILE = path.join(WORKSPACE_DATA_DIR, 'workspace-store.json');
let workspaceWriteChain: Promise<void> = Promise.resolve();

async function readWorkspaceFromDisk(): Promise<Record<string, unknown> | null> {
  try {
    if (!fs.existsSync(WORKSPACE_STORE_FILE)) return null;
    const raw = await fs.promises.readFile(WORKSPACE_STORE_FILE, 'utf8');
    if (!raw.trim()) return null;
    const parsed = JSON.parse(raw) as unknown;
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return null;
    return parsed as Record<string, unknown>;
  } catch (err) {
    console.error('Error reading workspace-store.json:', err);
    return null;
  }
}

async function writeWorkspaceToDisk(payload: Record<string, unknown>): Promise<void> {
  const runWrite = async () => {
    await fs.promises.mkdir(WORKSPACE_DATA_DIR, { recursive: true });
    const tmpFile = `${WORKSPACE_STORE_FILE}.${process.pid}.${Date.now()}.tmp`;
    await fs.promises.writeFile(tmpFile, JSON.stringify(payload), 'utf8');
    await fs.promises.rename(tmpFile, WORKSPACE_STORE_FILE);
  };
  workspaceWriteChain = workspaceWriteChain.then(runWrite, runWrite);
  await workspaceWriteChain;
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '15mb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ ok: true, geminiConfigured: Boolean(process.env.GEMINI_API_KEY) });
  });

  app.get('/api/workspace', async (_req: Request, res: Response) => {
    const workspace = await readWorkspaceFromDisk();
    if (!workspace) {
      res.json({ exists: false, workspace: null });
      return;
    }
    res.json({ exists: true, workspace });
  });

  const handlePutWorkspace = async (req: Request, res: Response) => {
    const body = req.body as unknown;
    if (!body || typeof body !== 'object' || Array.isArray(body)) {
      res.status(400).json({ error: 'Invalid workspace payload.' });
      return;
    }
    const record = body as Record<string, unknown>;
    const updatedAtIso =
      typeof record.updatedAtIso === 'string' && record.updatedAtIso
        ? record.updatedAtIso
        : new Date().toISOString();
    const toStore: Record<string, unknown> = {
      ...record,
      version: 1,
      updatedAtIso,
    };
    try {
      await writeWorkspaceToDisk(toStore);
      res.json({ ok: true, updatedAtIso });
    } catch (err) {
      res.status(500).json({
        error: err instanceof Error ? err.message : 'Failed to save workspace on server.',
      });
    }
  };

  app.put('/api/workspace', handlePutWorkspace);
  app.post('/api/workspace', handlePutWorkspace);

  app.post('/api/gemini/special-mass-design', async (req: Request, res: Response) => {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
      res.status(503).json({
        error:
          'Falta configurar GEMINI_API_KEY en Settings > Secrets para usar el generador con IA. Puedes usar el generador sin IA mientras tanto.',
      });
      return;
    }

    const body = (req.body ?? {}) as {
      prompt?: unknown;
      seasonMood?: unknown;
      scheduleTitle?: unknown;
      daysCount?: unknown;
      currentDesign?: unknown;
      conversationHistory?: unknown;
    };

    const userPrompt = typeof body.prompt === 'string' ? body.prompt.trim() : '';
    const seasonMood = typeof body.seasonMood === 'string' ? body.seasonMood.trim() : 'solemn';
    const scheduleTitle =
      typeof body.scheduleTitle === 'string' ? body.scheduleTitle.trim() : 'SPECIAL LITURGY SCHEDULES';
    const daysCount = clampNum(body.daysCount, 1, 60, 7);

    const hasCurrentDesign =
      body.currentDesign && typeof body.currentDesign === 'object' && !Array.isArray(body.currentDesign);
    const currentDesignJson = hasCurrentDesign ? JSON.stringify(body.currentDesign) : '';

    const historyLines = Array.isArray(body.conversationHistory)
      ? body.conversationHistory
          .slice(-8)
          .map((m) => {
            if (!m || typeof m !== 'object') return null;
            const role = (m as { role?: unknown }).role === 'assistant' ? 'Designer' : 'User';
            const text = typeof (m as { text?: unknown }).text === 'string' ? (m as { text: string }).text.trim() : '';
            return text ? `${role}: ${text}` : null;
          })
          .filter((line): line is string => Boolean(line))
      : [];

    if (!userPrompt && !seasonMood) {
      res.status(400).json({ error: 'Describe el estilo o cambio de diseño que deseas.' });
      return;
    }

    try {
      const ai = new GoogleGenAI({
        apiKey,
        httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
      });

      const systemInstruction =
        'You are a master Catholic liturgical print typographer and interactive editorial sheet designer. ' +
        'Design print-ready, high-contrast, dignified liturgical schedule sheet formats for seminary/community chapels. ' +
        'When currentDesign is provided, preserve all existing properties of currentDesign EXCEPT the ones the user asked to change or improve. ' +
        'Ensure paperBgColor is light/printable (high contrast with dark ink textColor) and titleColor + accentColor look dignified and harmonious. ' +
        'Always respond in JSON matching the schema, explaining the applied change clearly in Spanish in designRationale.';

      const promptInput = [
        `Schedule title: "${scheduleTitle}" (${daysCount} days).`,
        `Liturgical mood / season preference: "${seasonMood}".`,
        currentDesignJson
          ? `Current active sheet design JSON (modify iteratively based on user feedback):\n${currentDesignJson}`
          : 'Starting from scratch.',
        historyLines.length > 0
          ? `Previous conversation:\n${historyLines.join('\n')}`
          : '',
        userPrompt
          ? `Latest user request: "${userPrompt}".`
          : 'Create an original, dignified liturgical print sheet layout.',
        'Choose harmonious typography from the allowed font list, balanced font sizes, borderStyle, flourishStyle, headerStyle, density, badgeLabel (short Latin or English solemnity seal, optional), and print-safe color hex values.',
      ]
        .filter(Boolean)
        .join('\n\n');

      const interaction = await withRetry(() =>
        ai.interactions.create({
          model: 'gemini-4-hydrogen',
          input: promptInput,
          system_instruction: systemInstruction,
          store: false,
          stream: false,
          response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              presetName: {
                type: 'string',
                description: 'Short creative name for this sheet design in Spanish or English (2-5 words).',
              },
              designRationale: {
                type: 'string',
                description: 'One concise Spanish sentence explaining the liturgical palette and typography choice.',
              },
              fontFamily: {
                type: 'string',
                enum: [...ALLOWED_FONTS],
              },
              titleSizePx: { type: 'integer' },
              subtitleSizePx: { type: 'integer' },
              headingSizePx: { type: 'integer' },
              bodySizePx: { type: 'integer' },
              titleColor: { type: 'string', description: '6-digit hex color like #991b1b' },
              subtitleColor: { type: 'string', description: '6-digit hex color like #475569' },
              textColor: { type: 'string', description: '6-digit dark ink hex color like #111827' },
              accentColor: { type: 'string', description: '6-digit hex accent color like #b45309' },
              paperBgColor: { type: 'string', description: 'Light print-friendly background hex like #ffffff or #fffdf7' },
              headerBgColor: { type: 'string', description: 'Subtle tint hex like #fef2f2 or #f8fafc' },
              tableTintColor: { type: 'string', description: 'Subtle alternating/header table tint hex like #f8fafc' },
              borderStyle: { type: 'string', enum: [...ALLOWED_BORDERS] },
              borderColor: { type: 'string', description: '6-digit hex border color' },
              flourishStyle: { type: 'string', enum: [...ALLOWED_FLOURISHES] },
              headerStyle: { type: 'string', enum: [...ALLOWED_HEADER_STYLES] },
              density: { type: 'string', enum: [...ALLOWED_DENSITIES] },
              badgeLabel: { type: 'string', description: 'Optional short crest label e.g. SOLEMNITAS or AD MAJOREM DEI GLORIAM' },
              showMatrixBorder: { type: 'boolean' },
            },
            required: [
              'presetName',
              'designRationale',
              'fontFamily',
              'titleSizePx',
              'subtitleSizePx',
              'headingSizePx',
              'bodySizePx',
              'titleColor',
              'subtitleColor',
              'textColor',
              'accentColor',
              'paperBgColor',
              'headerBgColor',
              'tableTintColor',
              'borderStyle',
              'borderColor',
              'flourishStyle',
              'headerStyle',
              'density',
              'showMatrixBorder',
            ],
            },
          },
        }),
      );

      let rawText = interaction.output_text?.trim() ?? '';
      if (!rawText && Array.isArray((interaction as { steps?: unknown[] }).steps)) {
        const steps = (interaction as { steps: Array<{ type?: string; content?: Array<{ type?: string; text?: string }> }> }).steps;
        rawText = steps
          .filter((s) => s.type === 'model_output' && Array.isArray(s.content))
          .flatMap((s) => s.content ?? [])
          .filter((c) => c.type === 'text' && typeof c.text === 'string')
          .map((c) => c.text ?? '')
          .join('')
          .trim();
      }

      if (!rawText) {
        res.status(502).json({ error: 'Gemini devolvió una respuesta vacía.' });
        return;
      }

      const cleanedJson = rawText
        .replace(/^```(?:json)?\s*/i, '')
        .replace(/\s*```$/i, '')
        .trim();

      let parsed: Record<string, unknown>;
      try {
        parsed = JSON.parse(cleanedJson) as Record<string, unknown>;
      } catch {
        const objMatch = cleanedJson.match(/\{[\s\S]*\}/);
        if (!objMatch) {
          res.status(502).json({ error: 'La respuesta de IA no tuvo un formato JSON válido. Intenta de nuevo.' });
          return;
        }
        parsed = JSON.parse(objMatch[0]) as Record<string, unknown>;
      }

      const design = {
        fontFamily: pickEnum(parsed.fontFamily, ALLOWED_FONTS, 'Cormorant Garamond'),
        titleSizePx: clampNum(parsed.titleSizePx, 20, 38, 28),
        subtitleSizePx: clampNum(parsed.subtitleSizePx, 12, 22, 15),
        headingSizePx: clampNum(parsed.headingSizePx, 15, 24, 19),
        bodySizePx: clampNum(parsed.bodySizePx, 12, 19, 15),
        titleColor: sanitizeHex(parsed.titleColor, '#991b1b'),
        subtitleColor: sanitizeHex(parsed.subtitleColor, '#475569'),
        textColor: sanitizeHex(parsed.textColor, '#111827'),
        accentColor: sanitizeHex(parsed.accentColor, '#b45309'),
        paperBgColor: sanitizeHex(parsed.paperBgColor, '#ffffff'),
        headerBgColor: sanitizeHex(parsed.headerBgColor, '#fffbeb'),
        tableTintColor: sanitizeHex(parsed.tableTintColor, '#f8fafc'),
        borderStyle: pickEnum(parsed.borderStyle, ALLOWED_BORDERS, 'double'),
        borderColor: sanitizeHex(parsed.borderColor, '#cbd5e1'),
        flourishStyle: pickEnum(parsed.flourishStyle, ALLOWED_FLOURISHES, 'classic-cross'),
        headerStyle: pickEnum(parsed.headerStyle, ALLOWED_HEADER_STYLES, 'framed-banner'),
        density: pickEnum(parsed.density, ALLOWED_DENSITIES, 'standard'),
        badgeLabel:
          typeof parsed.badgeLabel === 'string'
            ? parsed.badgeLabel.trim().slice(0, 48)
            : '',
        showMatrixBorder: Boolean(parsed.showMatrixBorder),
        mottoTop: 'Thy Kingdom Come!',
        mottoBottom: 'Through the Kingdom of Christ to the Glory of God!',
      };

      res.json({
        presetName:
          typeof parsed.presetName === 'string' && parsed.presetName.trim()
            ? parsed.presetName.trim().slice(0, 60)
            : 'Diseño Litúrgico IA',
        designRationale:
          typeof parsed.designRationale === 'string' ? parsed.designRationale.trim() : '',
        design,
      });
    } catch (err) {
      const rawMessage = err instanceof Error ? err.message : 'Error llamando a Gemini API.';
      const isBillingProjectUnavailable = /free tier is not available for this project/i.test(rawMessage);
      const isAuthError = /PERMISSION_DENIED|API_KEY_INVALID|401|403/i.test(rawMessage);
      const isQuotaError = /RESOURCE_EXHAUSTED|429/i.test(rawMessage);

      let friendlyError = rawMessage;
      let code: string = 'GEMINI_ERROR';
      let status = 500;

      if (isBillingProjectUnavailable) {
        status = 403;
        code = 'BILLING_REQUIRED';
        friendlyError =
          'La clave de Gemini API de este proyecto requiere facturación activa (el nivel gratuito no está habilitado en este proyecto). Selecciona una clave con facturación en Settings > Secrets o usa el Diseño Offline mientras tanto.';
      } else if (isAuthError) {
        status = 403;
        code = 'API_KEY_ERROR';
        friendlyError =
          'La clave de Gemini API no tiene permiso o es inválida. Verifica la clave en Settings > Secrets.';
      } else if (isQuotaError) {
        status = 429;
        code = 'QUOTA_EXCEEDED';
        friendlyError =
          'Se alcanzó el límite de solicitudes de Gemini API. Espera unos segundos o revisa tu cuota en Settings > Secrets.';
      }

      res.status(status).json({ error: friendlyError, code, detail: rawMessage });
    }
  });

  if (!IS_PROD) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      const indexHtml = path.join(distDir, 'index.html');
      if (fs.existsSync(indexHtml)) {
        res.sendFile(indexHtml);
      } else {
        res.status(404).send('Build output not found. Run npm run build first.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Ordo Litúrgico server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
