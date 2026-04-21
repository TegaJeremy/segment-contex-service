import {
  insertEvent,
  getRecentEvents,
  countEventsByUser,
} from '../repositories/eventRepository';
import { query } from '@segment/db';

jest.mock('@segment/db', () => ({
  query: jest.fn(),
}));

const mockQuery = query as jest.MockedFunction<typeof query>;

const TENANT_ID = '00000000-0000-0000-0000-000000000001';

const fakeEvent = {
  event_id: 'evt-123',
  user_id: 'user-abc',
  event_type: 'page_view',
  payload: { page: '/home' },
};

describe('eventRepository', () => {

  beforeEach(() => jest.clearAllMocks());

 

  it('should insert an event and return it', async () => {
    const mockRow = {
      id: 'evt-123',
      tenant_id: TENANT_ID,
      user_id: 'user-abc',
      event_type: 'page_view',
      payload: { page: '/home' },
      created_at: new Date(),
    };

    mockQuery.mockResolvedValueOnce({
      rows: [mockRow],
      rowCount: 1,
    } as never);

    const result = await insertEvent(fakeEvent, TENANT_ID);

    expect(result).toEqual(mockRow);
        expect(mockQuery).toHaveBeenCalledWith(
      expect.stringContaining('ON CONFLICT (id) DO NOTHING'),
      expect.any(Array)
    );
  });

  it('should return null if event is a duplicate', async () => {
    
    mockQuery.mockResolvedValueOnce({
      rows: [],
      rowCount: 0,
    } as never);

    const result = await insertEvent(fakeEvent, TENANT_ID);

    expect(result).toBeNull();
  });



  it('should return recent events for a tenant', async () => {
    const mockRows = [
      { id: 'evt-1', tenant_id: TENANT_ID, user_id: 'user-1', event_type: 'purchase' },
      { id: 'evt-2', tenant_id: TENANT_ID, user_id: 'user-2', event_type: 'page_view' },
    ];

    mockQuery.mockResolvedValueOnce({
      rows: mockRows,
      rowCount: 2,
    } as never);

    const result = await getRecentEvents(TENANT_ID);

    expect(result).toHaveLength(2);
    expect(result[0].id).toBe('evt-1');
  });

  

  it('should return the count of events for a user', async () => {
    mockQuery.mockResolvedValueOnce({
      rows: [{ count: '42' }],
      rowCount: 1,
    } as never);

    const count = await countEventsByUser('user-abc', TENANT_ID);

    expect(count).toBe(42);
    expect(typeof count).toBe('number');
  });

  it('should return last N events for a user', async () => {
    const mockRows = [
      { id: 'evt-1', tenant_id: TENANT_ID, user_id: 'user-abc', event_type: 'purchase', payload: null, created_at: new Date() },
    ];

    mockQuery.mockResolvedValueOnce({ rows: mockRows, rowCount: 1 } as never);

    const { getLastNEventsByUser } = await import('../repositories/eventRepository');
    const result = await getLastNEventsByUser('user-abc', TENANT_ID, 50);

    expect(result).toHaveLength(1);
  });

});