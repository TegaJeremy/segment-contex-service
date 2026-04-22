import request from 'supertest';
import { createApp } from '../app';
import { ingestEvent, getRecentEventsForTenant } from '../services/eventService';
import { query } from '@segment/db';

jest.mock('@segment/db', () => ({ query: jest.fn() }));
jest.mock('../services/eventService', () => ({
  ingestEvent: jest.fn(),
  getRecentEventsForTenant: jest.fn(),
}));

const mockQuery = query as jest.MockedFunction<typeof query>;
const mockIngest = ingestEvent as jest.MockedFunction<typeof ingestEvent>;
const mockGetRecent = getRecentEventsForTenant as jest.MockedFunction<typeof getRecentEventsForTenant>;

const app = createApp();

const VALID_API_KEY = 'dev-api-key-12345';
const VALID_UUID = '550e8400-e29b-41d4-a716-446655440000';
const TENANT = {
  id: '00000000-0000-0000-0000-000000000001',
  name: 'Dev Tenant',
  api_key: VALID_API_KEY,
  created_at: new Date(),
};

function mockValidTenant() {
  mockQuery.mockResolvedValueOnce({
    rows: [TENANT],
    rowCount: 1,
  } as never);
}

describe('eventController', () => {

  beforeEach(() => jest.clearAllMocks());

  it('should return 202 when event is valid', async () => {
    mockValidTenant();
    mockIngest.mockResolvedValueOnce({
      messageId: 'msg-123',
      eventId: VALID_UUID,
    });

    const res = await request(app)
      .post('/api/events')
      .set('x-api-key', VALID_API_KEY)
      .send({
        event_id: VALID_UUID,
        user_id: 'user-1',
        event_type: 'page_view',
        payload: { page: '/home' },
      });

    expect(res.status).toBe(202);
    expect(res.body.success).toBe(true);
    expect(res.body.data.eventId).toBe(VALID_UUID);
  });

  it('should return 400 if user_id is missing', async () => {
    mockValidTenant();

    const res = await request(app)
      .post('/api/events')
      .set('x-api-key', VALID_API_KEY)
      .send({
        event_id: VALID_UUID,
        event_type: 'page_view',
      });

    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
  });

  it('should return 400 if event_type is missing', async () => {
    mockValidTenant();

    const res = await request(app)
      .post('/api/events')
      .set('x-api-key', VALID_API_KEY)
      .send({
        event_id: VALID_UUID,
        user_id: 'user-1',
      });

    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
  });

  it('should return 400 if event_id is not a valid UUID', async () => {
    mockValidTenant();

    const res = await request(app)
      .post('/api/events')
      .set('x-api-key', VALID_API_KEY)
      .send({
        event_id: 'not-a-uuid',
        user_id: 'user-1',
        event_type: 'page_view',
      });

    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
    expect(res.body.error).toContain('valid UUID');
  });

  it('should return 401 if api key is missing', async () => {
    const res = await request(app)
      .post('/api/events')
      .send({
        event_id: VALID_UUID,
        user_id: 'user-1',
        event_type: 'page_view',
      });

    expect(res.status).toBe(401);
  });

  it('should return 500 if ingestEvent throws', async () => {
    mockValidTenant();
    mockIngest.mockRejectedValueOnce(new Error('Pub/Sub down'));

    const res = await request(app)
      .post('/api/events')
      .set('x-api-key', VALID_API_KEY)
      .send({
        event_id: VALID_UUID,
        user_id: 'user-1',
        event_type: 'page_view',
      });

    expect(res.status).toBe(500);
    expect(res.body.success).toBe(false);
  });

  it('should return 200 with list of events', async () => {
    mockValidTenant();
    mockGetRecent.mockResolvedValueOnce([
      {
        id: VALID_UUID,
        tenant_id: TENANT.id,
        user_id: 'user-1',
        event_type: 'purchase',
        payload: null,
        created_at: new Date(),
      },
    ]);

    const res = await request(app)
      .get('/api/events')
      .set('x-api-key', VALID_API_KEY);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data).toHaveLength(1);
  });

  it('should return 500 if getRecentEventsForTenant throws', async () => {
    mockValidTenant();
    mockGetRecent.mockRejectedValueOnce(new Error('DB error'));

    const res = await request(app)
      .get('/api/events')
      .set('x-api-key', VALID_API_KEY);

    expect(res.status).toBe(500);
    expect(res.body.success).toBe(false);
  });

});