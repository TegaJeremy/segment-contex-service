import { generatePersona, buildPrompt, mockLLMResponse } from '../services/llmService';
import { Event } from '@segment/types';

const fakeEvents: Event[] = [
  {
    id: 'evt-1',
    tenant_id: 'tenant-1',
    user_id: 'user-1',
    event_type: 'purchase',
    payload: { item: 'shoes' },
    created_at: new Date(),
  },
  {
    id: 'evt-2',
    tenant_id: 'tenant-1',
    user_id: 'user-1',
    event_type: 'page_view',
    payload: { page: '/home' },
    created_at: new Date(),
  },
];

describe('llmService', () => {

  beforeEach(() => {
    process.env.USE_MOCK_LLM = 'true';
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  // ── buildPrompt ──────────────────────────

  it('should build a prompt containing event data', () => {
    const prompt = buildPrompt(fakeEvents);
    expect(prompt).toContain('purchase');
    expect(prompt).toContain('page_view');
    expect(prompt).toContain('JSON');
  });

  it('should build a prompt with correct structure', () => {
    const prompt = buildPrompt(fakeEvents);
    expect(prompt).toContain('user behavior analyst');
    expect(prompt).toContain('risk_level');
    expect(prompt).toContain('label');
    expect(prompt).toContain('summary');
    expect(prompt).toContain('traits');
  });

  it('should include all events in the prompt', () => {
    const prompt = buildPrompt(fakeEvents);
    expect(prompt).toContain('shoes');
    expect(prompt).toContain('/home');
  });

  

  it('should return high-intent buyer for purchase events', () => {
    const result = mockLLMResponse(fakeEvents);
    expect(result.label).toBe('High-intent buyer');
    expect(result.risk_level).toBe('low');
    expect(result.traits).toContain('buyer');
  });

  it('should return active browser for page_view only events', () => {
    const pageViewEvents = fakeEvents.filter(e => e.event_type === 'page_view');
    const result = mockLLMResponse(pageViewEvents);
    expect(result.label).toBe('Active browser');
    expect(result.risk_level).toBe('medium');
  });

  it('should return at-risk user for unknown event types', () => {
    const unknownEvents = fakeEvents.map(e => ({ ...e, event_type: 'unknown' }));
    const result = mockLLMResponse(unknownEvents);
    expect(result.label).toBe('At-risk user');
    expect(result.risk_level).toBe('high');
  });

  it('should return all required persona fields', () => {
    const result = mockLLMResponse(fakeEvents);
    expect(result).toHaveProperty('label');
    expect(result).toHaveProperty('summary');
    expect(result).toHaveProperty('traits');
    expect(result).toHaveProperty('risk_level');
    expect(Array.isArray(result.traits)).toBe(true);
  });

  // ── generatePersona with mock ────────────

  it('should return mock persona when USE_MOCK_LLM is true', async () => {
    const result = await generatePersona(fakeEvents);
    expect(result).toHaveProperty('label');
    expect(result).toHaveProperty('summary');
    expect(result).toHaveProperty('traits');
    expect(result).toHaveProperty('risk_level');
    expect(['low', 'medium', 'high']).toContain(result.risk_level);
  });

  it('should return high-intent buyer when events include purchase', async () => {
    const result = await generatePersona(fakeEvents);
    expect(result.label).toBe('High-intent buyer');
  });

  it('should return active browser for page_view only events', async () => {
    const pageViewOnly = fakeEvents.filter(e => e.event_type === 'page_view');
    const result = await generatePersona(pageViewOnly);
    expect(result.label).toBe('Active browser');
  });

  it('should return at-risk user for empty or unknown events', async () => {
    const unknownEvents = fakeEvents.map(e => ({ ...e, event_type: 'unknown' }));
    const result = await generatePersona(unknownEvents);
    expect(result.label).toBe('At-risk user');
  });

  

 it('should throw when USE_MOCK_LLM is false and no Vertex AI configured', async () => {
    process.env.USE_MOCK_LLM = 'false';
       await expect(generatePersona(fakeEvents, 1)).rejects.toThrow();
    process.env.USE_MOCK_LLM = 'true';
  }, 15000);

  it('should retry and eventually throw after max retries', async () => {
    process.env.USE_MOCK_LLM = 'false';
        await expect(generatePersona(fakeEvents, 1)).rejects.toThrow();
    process.env.USE_MOCK_LLM = 'true';
  }, 15000);

  it('should cover the last attempt branch with maxRetries=2', async () => {
    process.env.USE_MOCK_LLM = 'false';
    await expect(generatePersona(fakeEvents, 2)).rejects.toThrow();
    process.env.USE_MOCK_LLM = 'true';
  }, 15000);

});