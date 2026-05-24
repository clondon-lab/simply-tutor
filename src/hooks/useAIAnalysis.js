import { buildAnalysisPrompt } from '../utils/prompts';

const API_KEY = import.meta.env.VITE_ANTHROPIC_API_KEY;
const MODEL = 'claude-sonnet-4-5';

async function callAnthropic(messages) {
  const res = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': API_KEY,
      'anthropic-version': '2023-06-01',
      'anthropic-dangerous-direct-browser-access': 'true',
    },
    body: JSON.stringify({ model: MODEL, max_tokens: 2000, messages }),
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    const status = res.status;
    if (status === 429) throw new Error('RATE_LIMIT');
    throw new Error(err.error?.message || `API_ERROR_${status}`);
  }

  const data = await res.json();
  return data.content[0].text;
}

export function useAIAnalysis() {
  async function analyzeImage(base64Image, mediaType, classNotes, practiceExample) {
    const messages = [
      {
        role: 'user',
        content: [
          { type: 'image', source: { type: 'base64', media_type: mediaType, data: base64Image } },
          { type: 'text', text: buildAnalysisPrompt(classNotes, practiceExample) },
        ],
      },
    ];
    return callAnthropic(messages);
  }

  async function sendFollowUp(base64Image, mediaType, classNotes, practiceExample, originalResponse, priorFollowUps, newQuestion) {
    const messages = [
      {
        role: 'user',
        content: [
          { type: 'image', source: { type: 'base64', media_type: mediaType, data: base64Image } },
          { type: 'text', text: buildAnalysisPrompt(classNotes, practiceExample) },
        ],
      },
      { role: 'assistant', content: originalResponse },
      ...priorFollowUps,
      { role: 'user', content: newQuestion },
    ];
    return callAnthropic(messages);
  }

  return { analyzeImage, sendFollowUp };
}
