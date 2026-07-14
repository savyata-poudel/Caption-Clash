import { ChallengeType, Prisma } from '@prisma/client';

export interface ChallengeMeta {
  type: ChallengeType;
  title: string;
  description: string;
}

/** Friendly title/description for each ChallengeType enum value (wheel segments). */
export const CHALLENGE_META: ChallengeMeta[] = [
  {
    type: 'CAPTION_THIS',
    title: 'Caption This Photo',
    description: 'Write the funniest, sharpest caption you can for the photo shown.',
  },
  {
    type: 'EMOJI_ONLY',
    title: 'Emoji Only',
    description: 'Caption the photo using nothing but emoji — no letters or numbers allowed.',
  },
  {
    type: 'ONE_WORD',
    title: 'One Word Only',
    description: 'Sum up the photo in exactly one word. Make it count.',
  },
  {
    type: 'MEME_CAPTION',
    title: 'Meme Caption',
    description: 'Turn this photo into a meme with a classic top-text/bottom-text style caption.',
  },
  {
    type: 'MOVIE_TITLE',
    title: 'Movie Title',
    description: 'Give this photo a movie title and, if you like, a tagline.',
  },
  {
    type: 'FAKE_NEWS_HEADLINE',
    title: 'Fake News Headline',
    description: 'Write a ridiculous breaking-news headline to go with this photo.',
  },
  {
    type: 'ROAST_THIS',
    title: 'Roast This Picture',
    description: 'Roast the photo. Keep it funny, not mean.',
  },
  {
    type: 'MOTIVATIONAL',
    title: 'Motivational Caption',
    description: 'Turn this photo into an inspirational poster-style caption.',
  },
  {
    type: 'ROMANTIC',
    title: 'Romantic Caption',
    description: 'Write the most dramatically romantic caption you can for this photo.',
  },
  {
    type: 'ANIMAL_VOICE',
    title: 'Animal Voice',
    description: "Caption the photo as if it's being narrated by an animal in it (or nearby).",
  },
  {
    type: 'AI_STORY_STARTER',
    title: 'AI Story Starter',
    description: 'Write the opening line of a short story inspired by this photo.',
  },
  {
    type: 'WEIRD_AD',
    title: 'Weird Advertisement',
    description: 'Turn this photo into an ad for the strangest possible product or service.',
  },
];

export const CHALLENGE_TYPES: ChallengeType[] = CHALLENGE_META.map((c) => c.type);

export interface AchievementDef {
  key: string;
  name: string;
  description: string;
  icon: string;
  xpReward: number;
  criteria: Prisma.InputJsonValue;
}

/** The 9 named achievements from the product spec. */
export const ACHIEVEMENT_DEFS: AchievementDef[] = [
  {
    key: 'first_win',
    name: 'First Win',
    description: 'Win your first round.',
    icon: '🏆',
    xpReward: 25,
    criteria: { metric: 'totalWins', gte: 1 },
  },
  {
    key: 'hundred_captions',
    name: '100 Captions',
    description: 'Submit 100 captions.',
    icon: '✍️',
    xpReward: 100,
    criteria: { metric: 'captionCount', gte: 100 },
  },
  {
    key: 'thousand_likes',
    name: '1000 Likes',
    description: 'Receive 1000 total likes across your captions.',
    icon: '❤️',
    xpReward: 200,
    criteria: { metric: 'likesReceived', gte: 1000 },
  },
  {
    key: 'funny_master',
    name: 'Funny Master',
    description: 'Get a single caption to 50+ likes.',
    icon: '😂',
    xpReward: 75,
    criteria: { metric: 'maxCaptionLikes', gte: 50 },
  },
  {
    key: 'caption_king',
    name: 'Caption King',
    description: 'Win 10 rounds.',
    icon: '👑',
    xpReward: 150,
    criteria: { metric: 'totalWins', gte: 10 },
  },
  {
    key: 'meme_legend',
    name: 'Meme Legend',
    description: 'Win 5 Meme Caption challenges.',
    icon: '🐸',
    xpReward: 150,
    criteria: { metric: 'memeWins', gte: 5 },
  },
  {
    key: 'spin_addict',
    name: 'Spin Addict',
    description: 'Spin the wheel 50 times.',
    icon: '🎡',
    xpReward: 50,
    criteria: { metric: 'spinCount', gte: 50 },
  },
  {
    key: 'night_owl',
    name: 'Night Owl',
    description: 'Submit a caption between midnight and 5am.',
    icon: '🦉',
    xpReward: 30,
    criteria: { metric: 'nightOwlCaptions', gte: 1 },
  },
  {
    key: 'weekend_warrior',
    name: 'Weekend Warrior',
    description: 'Submit a caption on a Saturday or Sunday.',
    icon: '🎮',
    xpReward: 30,
    criteria: { metric: 'weekendCaptions', gte: 1 },
  },
];

/** Curated seed images (free hotlink-friendly sources: picsum.photos / loremflickr). */
export const CURATED_IMAGES: { url: string; category: 'ANIMALS' | 'SPORTS' | 'NATURE' | 'MEME' | 'RANDOM' }[] = [
  { url: 'https://loremflickr.com/800/600/dog', category: 'ANIMALS' },
  { url: 'https://loremflickr.com/800/600/cat', category: 'ANIMALS' },
  { url: 'https://loremflickr.com/800/600/panda', category: 'ANIMALS' },
  { url: 'https://loremflickr.com/800/600/parrot', category: 'ANIMALS' },
  { url: 'https://picsum.photos/seed/animal5/800/600', category: 'ANIMALS' },
  { url: 'https://loremflickr.com/800/600/football', category: 'SPORTS' },
  { url: 'https://loremflickr.com/800/600/basketball', category: 'SPORTS' },
  { url: 'https://loremflickr.com/800/600/skateboard', category: 'SPORTS' },
  { url: 'https://picsum.photos/seed/sports4/800/600', category: 'SPORTS' },
  { url: 'https://loremflickr.com/800/600/mountain', category: 'NATURE' },
  { url: 'https://loremflickr.com/800/600/waterfall', category: 'NATURE' },
  { url: 'https://loremflickr.com/800/600/forest', category: 'NATURE' },
  { url: 'https://picsum.photos/seed/nature4/800/600', category: 'NATURE' },
  { url: 'https://picsum.photos/seed/nature5/800/600', category: 'NATURE' },
  { url: 'https://loremflickr.com/800/600/meme', category: 'MEME' },
  { url: 'https://loremflickr.com/800/600/funny', category: 'MEME' },
  { url: 'https://picsum.photos/seed/meme3/800/600', category: 'MEME' },
  { url: 'https://picsum.photos/seed/random1/800/600', category: 'RANDOM' },
  { url: 'https://picsum.photos/seed/random2/800/600', category: 'RANDOM' },
  { url: 'https://picsum.photos/seed/random3/800/600', category: 'RANDOM' },
];
