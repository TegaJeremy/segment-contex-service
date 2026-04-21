import request from 'supertest';
import { createApp } from '../app';
import { getPersona } from '../services/personaService';
import { query } from '@segment/db';

jest.mock('@segment/db', () => ({ query: jest.fn() }));
jest.mock('../services/personaService', () => ({
  getPersona: jest.fn(),
}));

const mockQuery = query as jest.MockedFunction<typeof query>;
const mockGetPersona = getPersona as jest.MockedFunction<typeof getPersona>;

const app = createApp();

const VALID_API_KEY = 'dev-api-key-12345';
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

describe('personaController', () => {

  beforeEach(() => jest.clearAllMocks());

  it('should return 200 with persona if found', async () => {
    mockValidTenant();
    mockGetPersona.mockResolvedValueOnce({
      id: 'persona-1',
      tenant_id: TENANT.id,
      user_id: 'user-abc',
      persona_label: 'High-intent buyer',
      summary: 'Strong purchase intent.',
      raw_response: null,
      generated_at: new Date(),
      status: 'done',
    });

    const res = await request(app)
      .get('/api/personas/user-abc')
      .set('x-api-key', VALID_API_KEY);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.persona_label).toBe('High-intent buyer');
  });

  it('should return 404 if persona not found', async () => {
    mockValidTenant();
    mockGetPersona.mockResolvedValueOnce(null);

    const res = await request(app)
      .get('/api/personas/unknown-user')
      .set('x-api-key', VALID_API_KEY);

    expect(res.status).toBe(404);
    expect(res.body.success).toBe(false);
  });

  it('should return 401 if no api key', async () => {
    const res = await request(app)
      .get('/api/personas/user-abc');

    expect(res.status).toBe(401);
  });

  it('should return 500 if getPersona throws', async () => {
    mockValidTenant();
    mockGetPersona.mockRejectedValueOnce(new Error('DB error'));

    const res = await request(app)
      .get('/api/personas/user-abc')
      .set('x-api-key', VALID_API_KEY);

    expect(res.status).toBe(500);
    expect(res.body.success).toBe(false);
  });

});