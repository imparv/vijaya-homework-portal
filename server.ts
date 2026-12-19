import 'dotenv/config';
import express, { Request, Response } from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const isProduction = process.env.NODE_ENV === 'production';

const ALLOWED_SUBJECTS = new Set([
  'Mathematics',
  'Science',
  'English',
  'Social Studies',
  'Hindi',
  'Computer Science',
  'Physics',
  'Chemistry',
  'Biology',
]);

const ALLOWED_CLASSES = new Set([
  'Class 6',
  'Class 7',
  'Class 8',
  'Class 9',
  'Class 10',
  'Class 11',
  'Class 12',
]);

const ALLOWED_IMAGE_MIMES = new Set(['image/jpeg', 'image/png', 'image/webp']);

// In-memory rate limiter per client IP (20 requests per 60 seconds)
const rateLimitMap = new Map<string, number[]>();
const RATE_LIMIT_WINDOW_MS = 60_000;
const RATE_LIMIT_MAX_REQUESTS = 20;

function isRateLimited(ip: string): boolean {
  const now = Date.now();
  const recent = (rateLimitMap.get(ip) ?? []).filter((ts) => now - ts < RATE_LIMIT_WINDOW_MS);
  if (recent.length >= RATE_LIMIT_MAX_REQUESTS) {
    rateLimitMap.set(ip, recent);
    return true;
  }
  recent.push(now);
  rateLimitMap.set(ip, recent);
  // Periodic pruning
  if (rateLimitMap.size > 500) {
    for (const [key, timestamps] of rateLimitMap.entries()) {
      const alive = timestamps.filter((ts) => now - ts < RATE_LIMIT_WINDOW_MS);
      if (alive.length === 0) rateLimitMap.delete(key);
      else rateLimitMap.set(key, alive);
    }
  }
  return false;
}

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

interface ChatTurn {
  role: 'user' | 'model';
  text: string;
}

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '4mb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ status: 'ok' });
  });

  app.post('/api/doubt-solver', async (req: Request, res: Response) => {
    const clientIp = req.ip || req.socket.remoteAddress || 'unknown';
    if (isRateLimited(clientIp)) {
      res.status(429).json({
        error: 'Too many questions asked in a minute. Please wait a few seconds and try again.',
      });
      return;
    }

    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error:
          'The AI doubt solver key is not configured yet. Please set GEMINI_API_KEY in Settings > Secrets.',
      });
      return;
    }

    const body = req.body as Record<string, unknown>;
    const subject = typeof body.subject === 'string' ? body.subject.trim() : '';
    const classLevel = typeof body.classLevel === 'string' ? body.classLevel.trim() : '';
    const question = typeof body.question === 'string' ? body.question.trim() : '';
    const rawHistory = Array.isArray(body.history) ? body.history : [];
    const rawImage = body.image && typeof body.image === 'object' ? (body.image as Record<string, unknown>) : null;

    if (!ALLOWED_SUBJECTS.has(subject)) {
      res.status(400).json({ error: 'Please select a valid school subject.' });
      return;
    }
    if (!ALLOWED_CLASSES.has(classLevel)) {
      res.status(400).json({ error: 'Please select a valid class (Class 6 to Class 12).' });
      return;
    }
    if (!question || question.length > 2000) {
      res.status(400).json({ error: 'Please enter a clear question (up to 2,000 characters).' });
      return;
    }

    // Sanitize up to 8 previous turns for follow-up context
    const safeHistory: ChatTurn[] = [];
    for (const item of rawHistory.slice(-8)) {
      if (item && typeof item === 'object') {
        const entry = item as Record<string, unknown>;
        const role = entry.role === 'user' || entry.role === 'model' ? entry.role : null;
        const text = typeof entry.text === 'string' ? entry.text.trim().slice(0, 1800) : '';
        if (role && text) {
          safeHistory.push({ role, text });
        }
      }
    }

    let validatedImage: { mimeType: string; data: string } | null = null;
    if (rawImage) {
      const mimeType = typeof rawImage.mimeType === 'string' ? rawImage.mimeType.trim() : '';
      const data = typeof rawImage.data === 'string' ? rawImage.data.trim() : '';
      if (!ALLOWED_IMAGE_MIMES.has(mimeType)) {
        res.status(400).json({ error: 'Only PNG, JPEG, or WebP question images are supported.' });
        return;
      }
      if (!data || data.length > 3_200_000 || !/^[A-Za-z0-9+/=]+$/.test(data)) {
        res.status(400).json({ error: 'Image is too large or invalid. Please use an image under 2 MB.' });
        return;
      }
      validatedImage = { mimeType, data };
    }

    const systemInstruction = [
      `You are a patient, encouraging senior teacher at Vijay School helping a ${classLevel} student solve a ${subject} doubt.`,
      `Give accurate, age-appropriate, step-by-step explanations aligned with standard Indian school curriculum (NCERT/CBSE).`,
      `Formatting rules:`,
      `- Break solutions into clear numbered steps when solving math, physics, or chemistry problems.`,
      `- Use clean readable symbols (×, ÷, √, ², ³, →, ≈) instead of raw LaTeX delimiters like $...$ or \\frac.`,
      `- Always clearly state the "Final Answer:" on its own line at the end of problem-solving responses.`,
      `- Keep explanations concise, clear, and easy to study from (typically 120–320 words unless a detailed derivation is requested).`,
      `- Finish with a 1-sentence quick tip or concept check so the student truly understands.`,
      `- If the student's question is unrelated to academics or unsafe, gently redirect them back to their ${subject} studies.`,
    ].join('\n');

    const promptParts: string[] = [];
    if (safeHistory.length > 0) {
      promptParts.push('Previous conversation context:');
      for (const turn of safeHistory) {
        promptParts.push(`${turn.role === 'user' ? 'Student' : 'Teacher'}: ${turn.text}`);
      }
      promptParts.push('');
    }
    promptParts.push(`Student's current ${subject} question (${classLevel}):`);
    promptParts.push(question);

    const promptText = promptParts.join('\n');

    try {
      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        system_instruction: systemInstruction,
        generation_config: {
          thinking_level: subject === 'Mathematics' || subject === 'Physics' || subject === 'Chemistry' ? 'medium' : 'low',
        },
        input: validatedImage
          ? [
              {
                type: 'image',
                mime_type: validatedImage.mimeType,
                data: validatedImage.data,
              },
              {
                type: 'text',
                text: promptText,
              },
            ]
          : promptText,
        store: false,
      });

      const answer = interaction.output_text?.trim();
      if (!answer) {
        res.status(502).json({
          error: 'Could not generate an explanation right now. Please try rephrasing your question.',
        });
        return;
      }

      res.json({
        answer,
        subject,
        classLevel,
      });
    } catch (error) {
      const errMessage = error instanceof Error ? error.message : String(error);
      console.error('Doubt solver API error:', errMessage);

      if (errMessage.includes('429') || errMessage.includes('RESOURCE_EXHAUSTED')) {
        res.status(429).json({
          error: 'The AI tutor is receiving too many requests right now. Please wait a moment and try again.',
        });
        return;
      }
      if (errMessage.includes('API_KEY_INVALID') || errMessage.includes('PERMISSION_DENIED') || errMessage.includes('403')) {
        res.status(503).json({
          error: 'Please check that a valid GEMINI_API_KEY is configured in Settings > Secrets.',
        });
        return;
      }
      res.status(500).json({
        error: 'Unable to solve your doubt right now. Please check your connection and try again.',
      });
    }
  });

  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Vijay School Portal server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
