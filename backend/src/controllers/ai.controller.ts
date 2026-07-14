import { Response } from 'express';
import * as aiService from '../services/aiService';
import { ok } from '../utils/apiResponse';
import { AuthedRequest } from '../types';
import { ApiError } from '../utils/apiResponse';

export async function challengeIdea(_req: AuthedRequest, res: Response) {
  const idea = await aiService.challengeIdea();
  ok(res, idea);
}

export async function imagePrompt(_req: AuthedRequest, res: Response) {
  const prompt = await aiService.imagePrompt();
  ok(res, prompt);
}

export async function suggestCaption(req: AuthedRequest, res: Response) {
  const { imageId } = req.body;
  if (!imageId) throw ApiError.badRequest('imageId is required');
  const result = await aiService.suggestCaption(imageId);
  ok(res, result);
}

export async function roast(req: AuthedRequest, res: Response) {
  const { text } = req.body;
  if (!text) throw ApiError.badRequest('text is required');
  const result = await aiService.roast(text);
  ok(res, result);
}
