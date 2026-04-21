import { Event, PersonaResponse } from '@segment/types';



function sleep(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms));
}


export function buildPrompt(events: Event[]): string {
  const eventSummary = events.map(e => ({
    type: e.event_type,
    payload: e.payload,
    time: e.created_at,
  }));

  return `
You are a user behavior analyst for a data platform.

Given the following list of user events (most recent first),
generate a structured user persona in JSON format ONLY.
No explanation. No markdown. Just raw JSON.

The JSON must follow this EXACT structure:
{
  "label": "short persona label e.g. High-intent buyer",
  "summary": "2-3 sentence behavioral summary",
  "traits": ["trait1", "trait2", "trait3"],
  "risk_level": "low"
}

risk_level must be exactly one of: "low", "medium", "high"

User Events:
${JSON.stringify(eventSummary, null, 2)}
  `.trim();
}



export function mockLLMResponse(events: Event[]): PersonaResponse {
  const eventTypes = events.map(e => e.event_type);
  const hasPurchase = eventTypes.includes('purchase');
  const hasPageView = eventTypes.includes('page_view');

  if (hasPurchase) {
    return {
      label: 'High-intent buyer',
      summary: 'User has completed purchases and shows strong buying intent. Likely to convert again with the right offer.',
      traits: ['high-engagement', 'buyer', 'returning-user'],
      risk_level: 'low',
    };
  }

  if (hasPageView) {
    return {
      label: 'Active browser',
      summary: 'User is actively browsing but has not converted. May need a nudge to purchase.',
      traits: ['price-conscious', 'comparison-shopper', 'engaged'],
      risk_level: 'medium',
    };
  }

  return {
    label: 'At-risk user',
    summary: 'User activity is low and declining. At risk of churning without intervention.',
    traits: ['low-engagement', 'inactive', 'churn-risk'],
    risk_level: 'high',
  };
}


async function callVertexAI(prompt: string): Promise<PersonaResponse> {
  // TODO: replace with real Vertex AI call
  // Example of what the real implementation looks like:
  //
  // const { VertexAI } = require('@google-cloud/vertexai');
  // const vertexAI = new VertexAI({ project: process.env.GCP_PROJECT_ID });
  // const model = vertexAI.getGenerativeModel({ model: 'gemini-1.5-flash' });
  // const result = await model.generateContent(prompt);
  // const text = result.response.candidates[0].content.parts[0].text;
  // return JSON.parse(text) as PersonaResponse;

  throw new Error('Vertex AI not configured. Set USE_MOCK_LLM=true for development.');
}



export async function generatePersona(
  events: Event[],
  maxRetries = 4
): Promise<PersonaResponse> {

  // use mock in development/test
  if (process.env.USE_MOCK_LLM === 'true') {
    console.log('[LLM] Using mock response');
    return mockLLMResponse(events);
  }

  const prompt = buildPrompt(events);

  for (let attempt = 0; attempt < maxRetries; attempt++) {
    try {
      console.log(`[LLM] Attempt ${attempt + 1} of ${maxRetries}`);

      const response = await callVertexAI(prompt);

      // validate the response has the fields we need
      if (!response.label || !response.summary || !response.traits) {
        throw new Error('LLM returned invalid persona structure');
      }

      console.log('[LLM] Persona generated successfully');
      return response;

    } catch (err) {
      const isLastAttempt = attempt === maxRetries - 1;

      if (isLastAttempt) {
        console.error('[LLM] All retry attempts exhausted');
        throw err;
      }

      // exponential backoff: 1s, 2s, 4s, 8s
      const waitMs = Math.pow(2, attempt) * 1000;
      console.warn(`[LLM] Attempt ${attempt + 1} failed. Retrying in ${waitMs}ms...`);
      await sleep(waitMs);
    }
  }

  throw new Error('generatePersona: unexpected exit');
}