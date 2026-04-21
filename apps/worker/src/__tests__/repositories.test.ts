import {
  insertEvent,
  getLastNEventsByUser,
  countEventsByUser,
} from '../repositories/eventRepository';

import {
  upsertPersona,
  markPersonaPending,
  markPersonaFailed,
} from '../repositories/personaRepository';

import { query } from '@segment/db';

jest.mock('@segment/db', () => ({ query: jest.fn() }));

const mockQuery = query as jest.MockedFunction<typeof query>;

const TENANT_ID = 'tenant-1';
const USER_ID = 'user-1';

describe('worker eventRepository', () => {

  beforeEach(() => jest.clearAllMocks());

  it('should insert event and return it', async () => {
    const mockRow = {
      id: 'evt-1',
      tenant_id: TENANT_ID,
      user_id: USER_ID,
      event_type: 'page_view',
      payload: null,
      created_at: new Date(),
    };

    mockQuery.mockResolvedValueOnce({ rows: [mockRow], rowCount: 1 } as never);

    const result = await insertEvent(
      { event_id: 'evt-1', user_id: USER_ID, event_type: 'page_view' },
      TENANT_ID
    );

    expect(result).toEqual(mockRow);
    expect(mockQuery).toHaveBeenCalledWith(
      expect.stringContaining('ON CONFLICT (id) DO NOTHING'),
      expect.any(Array)
    );
  });

  it('should return null if event is duplicate', async () => {
    mockQuery.mockResolvedValueOnce({ rows: [], rowCount: 0 } as never);

    const result = await insertEvent(
      { event_id: 'evt-1', user_id: USER_ID, event_type: 'page_view' },
      TENANT_ID
    );

    expect(result).toBeNull();
  });

  it('should return last N events for a user', async () => {
    const mockRows = [
      { id: 'evt-1', tenant_id: TENANT_ID, user_id: USER_ID, event_type: 'purchase', payload: null, created_at: new Date() },
      { id: 'evt-2', tenant_id: TENANT_ID, user_id: USER_ID, event_type: 'page_view', payload: null, created_at: new Date() },
    ];

    mockQuery.mockResolvedValueOnce({ rows: mockRows, rowCount: 2 } as never);

    const result = await getLastNEventsByUser(USER_ID, TENANT_ID, 50);

    expect(result).toHaveLength(2);
    expect(mockQuery).toHaveBeenCalledWith(
      expect.stringContaining('ORDER BY created_at DESC'),
      [USER_ID, TENANT_ID, 50]
    );
  });

  it('should count events for a user', async () => {
    mockQuery.mockResolvedValueOnce({ rows: [{ count: '25' }], rowCount: 1 } as never);

    const count = await countEventsByUser(USER_ID, TENANT_ID);

    expect(count).toBe(25);
    expect(typeof count).toBe('number');
  });

});

describe('worker personaRepository', () => {

  beforeEach(() => jest.clearAllMocks());

  it('should upsert a persona', async () => {
    const mockPersona = {
      id: 'persona-1',
      tenant_id: TENANT_ID,
      user_id: USER_ID,
      persona_label: 'High-intent buyer',
      summary: 'Strong buyer intent.',
      raw_response: null,
      generated_at: new Date(),
      status: 'done',
    };

    mockQuery.mockResolvedValueOnce({ rows: [mockPersona], rowCount: 1 } as never);

    const result = await upsertPersona(USER_ID, TENANT_ID, {
      label: 'High-intent buyer',
      summary: 'Strong buyer intent.',
      traits: ['buyer'],
      risk_level: 'low',
    });

    expect(result.persona_label).toBe('High-intent buyer');
    expect(mockQuery).toHaveBeenCalledWith(
      expect.stringContaining('ON CONFLICT'),
      expect.any(Array)
    );
  });

  it('should mark persona as pending', async () => {
    mockQuery.mockResolvedValueOnce({ rows: [], rowCount: 1 } as never);

    await markPersonaPending(USER_ID, TENANT_ID);

    expect(mockQuery).toHaveBeenCalledWith(
      expect.stringContaining("'pending'"),
      [TENANT_ID, USER_ID]
    );
  });

  it('should mark persona as failed', async () => {
    mockQuery.mockResolvedValueOnce({ rows: [], rowCount: 1 } as never);

    await markPersonaFailed(USER_ID, TENANT_ID);

    expect(mockQuery).toHaveBeenCalledWith(
      expect.stringContaining("status = 'failed'"),
      [USER_ID, TENANT_ID]
    );
  });

});