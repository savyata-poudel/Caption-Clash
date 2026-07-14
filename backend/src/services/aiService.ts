import { prisma } from '../config/prisma';
import { env, aiProvider } from '../config/env';
import { logger } from '../utils/logger';
import { CHALLENGE_META } from '../utils/constants';

function pick<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

/** Calls the configured LLM provider with a plain-text prompt; returns null on any failure. */
async function callLLM(prompt: string, maxTokens = 200): Promise<string | null> {
  try {
    if (aiProvider === 'openai') {
      const res = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${env.OPENAI_API_KEY}`,
        },
        body: JSON.stringify({
          model: 'gpt-4o-mini',
          messages: [{ role: 'user', content: prompt }],
          max_tokens: maxTokens,
          temperature: 0.9,
        }),
      });
      if (!res.ok) throw new Error(`OpenAI ${res.status}`);
      const json = (await res.json()) as { choices?: { message?: { content?: string } }[] };
      return json.choices?.[0]?.message?.content?.trim() ?? null;
    }

    if (aiProvider === 'anthropic') {
      const res = await fetch('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-api-key': env.ANTHROPIC_API_KEY as string,
          'anthropic-version': '2023-06-01',
        },
        body: JSON.stringify({
          model: 'claude-3-5-haiku-20241022',
          max_tokens: maxTokens,
          messages: [{ role: 'user', content: prompt }],
        }),
      });
      if (!res.ok) throw new Error(`Anthropic ${res.status}`);
      const json = (await res.json()) as { content?: { text?: string }[] };
      return json.content?.[0]?.text?.trim() ?? null;
    }
  } catch (err) {
    logger.warn('AI provider call failed, falling back to templates:', (err as Error).message);
  }
  return null;
}

// ── Template pools (used whenever no provider is configured, or a live call fails) ──

const WACKY_ADJECTIVES = ['suspicious', 'majestic', 'unhinged', 'chaotic', 'legendary', 'cursed', 'glorious', 'feral'];
const WACKY_NOUNS = ['goose', 'wizard', 'intern', 'raccoon', 'CEO', 'time traveler', 'gremlin', 'llama'];

const CHALLENGE_IDEA_TEMPLATES = [
  (a: string, n: string) => `Caption this as if a ${a} ${n} is narrating it live on the news.`,
  (a: string, n: string) => `Write a caption from the point of view of a ${a} ${n} who just woke up here.`,
  (a: string, n: string) => `Turn this photo into a warning label written by a ${a} ${n}.`,
  (a: string, n: string) => `Describe this scene as a ${a} ${n} would text it to their group chat.`,
  (a: string, n: string) => `Give this photo a one-star review, written by a ${a} ${n}.`,
];

const IMAGE_PROMPT_TEMPLATES = [
  (a: string, n: string) => `A ${a} ${n} doing something it definitely shouldn't be doing indoors.`,
  (a: string, n: string) => `A ${a} ${n} caught mid-action at the worst possible moment.`,
  (a: string, n: string) => `A dramatically lit photo of a ${a} ${n} contemplating its life choices.`,
  (a: string, n: string) => `A ${a} ${n} photobombing an otherwise normal group photo.`,
];

const CAPTION_SUGGESTION_TEMPLATES = [
  'When you said "just one more" and now this is your life.',
  'Nobody: ... Absolutely nobody: ... This guy:',
  'POV: you ignored every warning label available.',
  'The audacity. The confidence. The complete lack of a plan.',
  '10/10, no notes, would witness chaos again.',
  'This is what "main character energy" actually looks like.',
  'Breaking: local legend does the unthinkable, refuses to elaborate.',
  'Me pretending I have a plan for the rest of the day.',
];

const ROAST_TEMPLATES = [
  (t: string) => `"${t}"? That caption tried its best, and its best was a participation trophy.`,
  (t: string) => `I've seen error messages with more personality than "${t}".`,
  (t: string) => `"${t}" — bold of you to submit that and expect applause.`,
  (t: string) => `Somewhere, a dictionary is filing a restraining order against "${t}".`,
  (t: string) => `"${t}" is the caption equivalent of a beige wall. Technically there. Not doing much.`,
];

export async function challengeIdea(): Promise<{ title: string; description: string; source: 'ai' | 'template' }> {
  const a = pick(WACKY_ADJECTIVES);
  const n = pick(WACKY_NOUNS);
  const templateText = pick(CHALLENGE_IDEA_TEMPLATES)(a, n);

  const aiText = await callLLM(
    `You are a witty game designer for a caption party game called "Spin & Snap". Invent one short, fun, ` +
      `original challenge prompt (one sentence, under 20 words) describing how players should caption a random photo. ` +
      `Reply with only the prompt sentence, no quotes, no preamble.`,
  );

  return {
    title: aiText ? 'AI Challenge Idea' : `Wildcard Challenge`,
    description: aiText ?? templateText,
    source: aiText ? 'ai' : 'template',
  };
}

export async function imagePrompt(): Promise<{ prompt: string; category: string; source: 'ai' | 'template' }> {
  const a = pick(WACKY_ADJECTIVES);
  const n = pick(WACKY_NOUNS);
  const templateText = pick(IMAGE_PROMPT_TEMPLATES)(a, n);
  const category = pick(['ANIMALS', 'SPORTS', 'NATURE', 'MEME', 'RANDOM']);

  const aiText = await callLLM(
    `Invent one short, vivid, funny image-generation prompt (under 25 words) for a caption party game photo. ` +
      `Reply with only the prompt, no quotes, no preamble.`,
  );

  return { prompt: aiText ?? templateText, category, source: aiText ? 'ai' : 'template' };
}

export async function suggestCaption(
  imageId: string,
): Promise<{ suggestions: string[]; source: 'ai' | 'template' }> {
  const image = await prisma.image.findUnique({ where: { id: imageId } });
  const categoryLabel = image?.category ?? 'RANDOM';

  const aiText = await callLLM(
    `Write 3 short, funny, distinct captions (each under 15 words) for a ${categoryLabel.toLowerCase()} ` +
      `category photo in a caption party game. Reply as a plain numbered list, nothing else.`,
    300,
  );

  if (aiText) {
    const suggestions = aiText
      .split('\n')
      .map((line) => line.replace(/^\s*\d+[.)]\s*/, '').trim())
      .filter(Boolean)
      .slice(0, 3);
    if (suggestions.length > 0) return { suggestions, source: 'ai' };
  }

  const shuffled = [...CAPTION_SUGGESTION_TEMPLATES].sort(() => Math.random() - 0.5);
  return { suggestions: shuffled.slice(0, 3), source: 'template' };
}

export async function roast(text: string): Promise<{ roast: string; source: 'ai' | 'template' }> {
  const templateText = pick(ROAST_TEMPLATES)(text);

  const aiText = await callLLM(
    `You are a playful, PG-13, never-mean-spirited roast comedian for a party game. Roast the following caption ` +
      `in one punchy sentence (under 30 words). Never include slurs or genuinely hurtful content. Caption: "${text}"`,
  );

  return { roast: aiText ?? templateText, source: aiText ? 'ai' : 'template' };
}

// keep CHALLENGE_META import used (documents which challenge titles exist for idea generation context)
export const _knownChallengeTitles = CHALLENGE_META.map((c) => c.title);
