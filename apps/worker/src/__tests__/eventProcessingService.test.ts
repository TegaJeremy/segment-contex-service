import { processEvent } from '../services/eventProcessingService';
import { insertEvent, countEventsByUser, getLastNEventsByUser } from '../repositories/eventRepository';
import { markPersonaPending, markPersonaFailed, upsertPersona } from '../repositories/personaRepository';
import { generatePersona } from '../services/llmService';
import { PubSubEventMessage } from '@segment/types';

jest.mock('../repositories/eventRepository', () => ({
  insertEvent: jest.fn(),
  countEventsByUser: jest.fn(),
  getLastNEventsByUser: jest.fn(),
}));

jest.mock('../repositories/personaRepository', () => ({
  markPersonaPending: jest.fn(),
  markPersonaFailed: jest.fn(),
  upsertPersona: jest.fn(),
}));

jest.mock('../services/llmService', () => ({
  generatePersona: jest.fn(),
}));

const mockInsertEvent = insertEvent as jest.MockedFunction<typeof insertEvent>;
const mockCountEvents = countEventsByUser as jest.MockedFunction<typeof countEventsByUser>;
const mockGetLastN = getLastNEventsByUser as jest.MockedFunction<typeof getLastNEventsByUser>;
const mockMarkPending = markPersonaPending as jest.MockedFunction<typeof markPersonaPending>;
const mockMarkFailed = markPersonaFailed as jest.MockedFunction<typeof markPersonaFailed>;
const mockUpsertPersona = upsertPersona as jest.MockedFunction<typeof upsertPersona>;
const mockGeneratePersona = generatePersona as jest.MockedFunction<typeof generatePersona>;

const fakeMessage: PubSubEventMessage = {
  event_id: 'evt-123',
  tenant_id: 'tenant-1',
  user_id: 'user-1',
  event_type: 'page_view',
  payload: {},
  created_at: new Date().toISOString(),
};

describe('eventProcessingService', () => {

  beforeEach(() => jest.clearAllMocks());

  it('should save event and skip persona if under threshold', async () => {
    mockInsertEvent.mockResolvedValueOnce({
      id: 'evt-123',
      tenant_id: 'tenant-1',
      user_id: 'user-1',
      event_type: 'page_view',
      payload: null,
      created_at: new Date(),
    });

    
    mockCountEvents.mockResolvedValueOnce(10);

    await processEvent(fakeMessage);

    expect(mockInsertEvent).toHaveBeenCalledTimes(1);
    expect(mockCountEvents).toHaveBeenCalledTimes(1);
    expect(mockMarkPending).not.toHaveBeenCalled();
    expect(mockGeneratePersona).not.toHaveBeenCalled();
  });

  it('should generate persona when event count hits threshold', async () => {
    mockInsertEvent.mockResolvedValueOnce({
      id: 'evt-123',
      tenant_id: 'tenant-1',
      user_id: 'user-1',
      event_type: 'page_view',
      payload: null,
      created_at: new Date(),
    });

    
    mockCountEvents.mockResolvedValueOnce(50);
    mockGetLastN.mockResolvedValueOnce([]);
    mockMarkPending.mockResolvedValueOnce(undefined);
    mockGeneratePersona.mockResolvedValueOnce({
      label: 'High-intent buyer',
      summary: 'Strong buyer intent.',
      traits: ['buyer'],
      risk_level: 'low',
    });
    mockUpsertPersona.mockResolvedValueOnce({} as never);

    await processEvent(fakeMessage);

    expect(mockMarkPending).toHaveBeenCalledTimes(1);
    expect(mockGeneratePersona).toHaveBeenCalledTimes(1);
    expect(mockUpsertPersona).toHaveBeenCalledTimes(1);
  });

  it('should skip processing if event is a duplicate', async () => {
    // null means ON CONFLICT fired — duplicate
    mockInsertEvent.mockResolvedValueOnce(null);

    await processEvent(fakeMessage);

    
    expect(mockCountEvents).not.toHaveBeenCalled();
    expect(mockGeneratePersona).not.toHaveBeenCalled();
  });

  it('should mark persona as failed if LLM throws', async () => {
    mockInsertEvent.mockResolvedValueOnce({
      id: 'evt-123',
      tenant_id: 'tenant-1',
      user_id: 'user-1',
      event_type: 'page_view',
      payload: null,
      created_at: new Date(),
    });

    mockCountEvents.mockResolvedValueOnce(50);
    mockGetLastN.mockResolvedValueOnce([]);
    mockMarkPending.mockResolvedValueOnce(undefined);

    
    mockGeneratePersona.mockRejectedValueOnce(new Error('LLM timeout'));
    mockMarkFailed.mockResolvedValueOnce(undefined);

    await processEvent(fakeMessage);

    
    expect(mockMarkFailed).toHaveBeenCalledTimes(1);
    expect(mockUpsertPersona).not.toHaveBeenCalled();
  });

});