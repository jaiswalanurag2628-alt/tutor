/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const app = express();

app.use(express.json({ limit: '1mb' }));

// Dedicated module-scope client for Gemini TTS (v1beta required for gemini-3.8-flash-lite-tts)
const audioAi = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  apiVersion: 'v1beta',
  httpOptions: {
    timeout: 15000,
    headers: {
      'User-Agent': 'aistudio-build',
    },
  },
});

const ALLOWED_VOICES = new Set(['Callirrhoe', 'Kore', 'Puck', 'Charon', 'Fenrir', 'Zephyr']);
const ALLOWED_LANGUAGES = new Set(['hi-IN', 'en-IN', 'en-US']);

interface CachedAudio {
  audio: string;
  mimeType: string;
  voice: string;
}

// Simple bounded in-memory cache so repeated tutorial replays are instant
const ttsCache = new Map<string, CachedAudio>();
const MAX_CACHE_ENTRIES = 60;

app.post('/api/tts', async (req: Request, res: Response) => {
  try {
    const rawText = typeof req.body?.text === 'string' ? req.body.text.trim() : '';
    const requestedVoice = typeof req.body?.voice === 'string' ? req.body.voice : 'Callirrhoe';
    const requestedLang = typeof req.body?.language === 'string' ? req.body.language : 'hi-IN';
    const requestedStyle =
      typeof req.body?.style === 'string' && req.body.style.trim()
        ? req.body.style.trim().slice(0, 200)
        : 'Warm, clear, easy-going tutorial narrator';

    if (!rawText) {
      res.status(400).json({ error: 'Text is required for speech synthesis.' });
      return;
    }

    if (rawText.length > 1000) {
      res.status(400).json({ error: 'Text must be 1000 characters or fewer.' });
      return;
    }

    if (!process.env.GEMINI_API_KEY) {
      res.status(500).json({
        error: 'Speech service is not configured. Please check your GEMINI_API_KEY in Settings > Secrets.',
      });
      return;
    }

    const voice = ALLOWED_VOICES.has(requestedVoice) ? requestedVoice : 'Callirrhoe';
    const language = ALLOWED_LANGUAGES.has(requestedLang) ? requestedLang : 'hi-IN';

    const cacheKey = `${voice}::${language}::${requestedStyle}::${rawText}`;
    const cached = ttsCache.get(cacheKey);
    if (cached) {
      res.json(cached);
      return;
    }

    const interaction = await audioAi.interactions.create(
      {
        model: 'gemini-3.8-flash-lite-tts',
        input: [
          {
            type: 'text',
            text: rawText,
            annotations: [
              {
                type: 'speech_metadata',
                style: requestedStyle,
              },
            ],
          },
        ],
        response_format: { type: 'audio' },
        generation_config: {
          speech_config: [
            {
              language,
              voice,
            },
          ],
        },
        store: false,
      },
      { maxRetries: 0 }
    );

    const outputAudio = interaction.output_audio;
    if (!outputAudio?.data) {
      res.status(502).json({ error: 'No audio data returned by the speech service.' });
      return;
    }

    const payload: CachedAudio = {
      audio: outputAudio.data,
      mimeType: outputAudio.mime_type || 'audio/wav',
      voice,
    };

    if (ttsCache.size >= MAX_CACHE_ENTRIES) {
      const oldestKey = ttsCache.keys().next().value;
      if (oldestKey) ttsCache.delete(oldestKey);
    }
    ttsCache.set(cacheKey, payload);

    res.json(payload);
  } catch (err: unknown) {
    const errorObj = err as { status?: number; message?: string };
    const status = typeof errorObj?.status === 'number' ? errorObj.status : 500;
    const message = errorObj?.message || 'Failed to generate Callirrhoe voiceover.';

    if (status === 403 || status === 400 || message.includes('API_KEY_INVALID') || message.includes('PERMISSION_DENIED')) {
      res.status(status === 400 ? 400 : 403).json({
        error: 'Unable to authenticate with the Gemini API. Please check your API key in Settings > Secrets.',
      });
      return;
    }

    if (status === 429 || message.includes('RESOURCE_EXHAUSTED')) {
      const isDailyLimit = message.toLowerCase().includes('per day');
      res.status(429).json({
        error: isDailyLimit
          ? 'Callirrhoe (Gemini TTS) reached the Free Tier daily limit (10 requests/day). Switch to Device Voice to hear audio immediately, or upgrade your API key in Settings > Secrets.'
          : 'Rate limit reached for Callirrhoe voice generation. Please wait a moment and try again, or switch to Device Voice.',
      });
      return;
    }

    console.error('TTS generation error:', err);
    res.status(status >= 400 && status < 600 ? status : 500).json({ error: message });
  }
});

async function startServer() {
  if (process.env.NODE_ENV === 'production') {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distPath, 'index.html'));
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
    console.log(`Server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
