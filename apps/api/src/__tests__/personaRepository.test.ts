import {
  getPersonaByUser,
  upsertPersona,
  markPersonaFailed,
} from '../repositories/personaRepository';
import { query } from '@segment/db';

jest.mock('@segment/db', () => ({
  query: jest.fn(),
}));

const mockQuery = query as jest.MockedFunction<typeof query>;

const TENANT_ID = '00000000-0000-0000-0000-000000000001';
const USER_ID = 'user-abc';

const fakePersonaData = {
  label: 'High-intent buyer',
  summary: 'User shows strong purchase intent.',
  traits: ['price-conscious', 'high-engagement'],
  risk_level: 'low' as const,
};

describe('personaRepository', () => {

  beforeEach(() => jest.clearAllMocks());

 

  it('should return persona if found', async () => {
    const mockPersona = {
      id: 'persona-1',
      tenant_id: TENANT_ID,
      user_id: USER_ID,
      persona_label: 'High-intent buyer',
      summary: 'User shows strong purchase intent.',
      raw_response: fakePersonaData,
      generated_at: new Date(),
      status: 'done',
    };

    mockQuery.mockResolvedValueOnce({
      rows: [mockPersona],
      rowCount: 1,
    } as never);

    const result = await getPersonaByUser(USER_ID, TENANT_ID);

    expect(result).toEqual(mockPersona);
  });

  it('should return null if persona not found', async () => {
    mockQuery.mockResolvedValueOnce({
      rows: [],
      rowCount: 0,
    } as never);

    const result = await getPersonaByUser(USER_ID, TENANT_ID);

    expect(result).toBeNull();
  });

 

  it('should upsert persona and return it', async () => {
    const mockPersona = {
      id: 'persona-1',
      tenant_id: TENANT_ID,
      user_id: USER_ID,
      persona_label: fakePersonaData.label,
      summary: fakePersonaData.summary,
      raw_response: fakePersonaData,
      generated_at: new Date(),
      status: 'done',
    };

    mockQuery.mockResolvedValueOnce({
      rows: [mockPersona],
      rowCount: 1,
    } as never);

    const result = await upsertPersona(USER_ID, TENANT_ID, fakePersonaData);

    expect(result.persona_label).toBe('High-intent buyer');
    expect(result.status).toBe('done');
    expect(mockQuery).toHaveBeenCalledWith(
      expect.stringContaining('ON CONFLICT'),
      expect.any(Array)
    );
  });

 

  it('should mark persona as failed', async () => {
    mockQuery.mockResolvedValueOnce({
      rows: [],
      rowCount: 1,
    } as never);

    await markPersonaFailed(USER_ID, TENANT_ID);

    expect(mockQuery).toHaveBeenCalledWith(
      expect.stringContaining("status = 'failed'"),
      [TENANT_ID, USER_ID]
    );
  });

});