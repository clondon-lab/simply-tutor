import { buildAlternativePrompt } from '../utils/prompts';

const API_KEY = import.meta.env.VITE_ANTHROPIC_API_KEY;
const MODEL = 'claude-sonnet-4-5';

export function useAlternative() {
  async function getAlternative(base64Image, mediaType, originalResponse, classNotes, previousAlternatives) {
    const priorAltText = previousAlternatives.length > 0
      ? `\n\nAlternatives already shown:\n${previousAlternatives.join('\n---\n')}\n\nDo NOT repeat any of the above methods.`
      : '';

    const messages = [
      {
        role: 'user',
        content: [
          { type: 'image', source: { type: 'base64', media_type: mediaType, data: base64Image } },
          { type: 'text', text: buildAlternativePrompt(classNotes) + priorAltText },
        ],
      },
      { role: 'assistant', content: originalResponse },
      {
        role: 'user',
        content: 'Show me a completely different way to solve this problem.' + priorAltText,
      },
    ];

    const res = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': API_KEY,
        'anthropic-version': '2023-06-01',
        'anthropic-dangerous-direct-browser-access': 'true',
      },
      body: JSON.stringify({ model: MODEL, max_tokens: 1500, messages }),
    });

    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      if (res.status === 429) throw new Error('RATE_LIMIT');
      throw new Error(err.error?.message || `API_ERROR_${res.status}`);
    }

    const data = await res.json();
    return data.content[0].text;
  }

  return { getAlternative };
}
