import { getPersona } from '../services/personaService';
import { getPersonaByUser } from '../repositories/personaRepository';

jest.mock('../repositories/personaRepository', () => ({
  getPersonaByUser: jest.fn(),
}));

const mockGetPersona = getPersonaByUser as jest.MockedFunction<typeof getPersonaByUser>;

const TENANT_ID = '00000000-0000-0000-0000-000000000001';
const USER_ID = 'user-abc';

describe('personaService', () => {

  beforeEach(() => jest.clearAllMocks());

  it('should return persona if it exists', async () => {
    const mockPersona = {
      id: 'persona-1',
      tenant_id: TENANT_ID,
      user_id: USER_ID,
      persona_label: 'High-intent buyer',
      summary: 'User shows strong purchase intent.',
      raw_response: null,
      generated_at: new Date(),
      status: 'done' as const,
    };

    mockGetPersona.mockResolvedValueOnce(mockPersona);

    const result = await getPersona(USER_ID, TENANT_ID);

    expect(result).toEqual(mockPersona);
    expect(mockGetPersona).toHaveBeenCalledWith(USER_ID, TENANT_ID);
  });

  it('should return null if persona does not exist yet', async () => {
    mockGetPersona.mockResolvedValueOnce(null);

    const result = await getPersona(USER_ID, TENANT_ID);

    expect(result).toBeNull();
  });

});