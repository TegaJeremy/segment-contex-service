import { Request, Response, NextFunction } from 'express';
import { tenantAuth } from '../middleware/tenantAuth';
import { query } from '@segment/db';

jest.mock('@segment/db', () => ({
  query: jest.fn(),
}));

const mockQuery = query as jest.MockedFunction<typeof query>;

function makeMocks() {
  const req = {
    headers: {},
  } as unknown as Request;

  const res = {
    status: jest.fn().mockReturnThis(),
    json: jest.fn().mockReturnThis(),
  } as unknown as Response;

  const next = jest.fn() as NextFunction;

  return { req, res, next };
}

describe('tenantAuth middleware', () => {

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('should return 401 if x-api-key header is missing', async () => {
    const { req, res, next } = makeMocks();

    req.headers = {};

    await tenantAuth(req, res, next);

    expect(res.status).toHaveBeenCalledWith(401);
    expect(res.json).toHaveBeenCalledWith({
      success: false,
      error: 'Missing x-api-key header',
    });
    expect(next).not.toHaveBeenCalled();
  });

  it('should return 401 if api key is invalid', async () => {
    const { req, res, next } = makeMocks();

    req.headers = { 'x-api-key': 'invalid-key' };

    mockQuery.mockResolvedValueOnce({
      rows: [],
      rowCount: 0,
    } as never);

    await tenantAuth(req, res, next);

    expect(res.status).toHaveBeenCalledWith(401);
    expect(res.json).toHaveBeenCalledWith({
      success: false,
      error: 'Invalid API key',
    });
    expect(next).not.toHaveBeenCalled();
  });

  it('should attach tenant to req and call next() if api key is valid', async () => {
    const { req, res, next } = makeMocks();

    req.headers = { 'x-api-key': 'dev-api-key-12345' };

    const fakeTenant = {
      id: '00000000-0000-0000-0000-000000000001',
      name: 'Dev Tenant',
      api_key: 'dev-api-key-12345',
      created_at: new Date(),
    };

    mockQuery.mockResolvedValueOnce({
      rows: [fakeTenant],
      rowCount: 1,
    } as never);

    await tenantAuth(req, res, next);

    expect(req.tenant).toEqual(fakeTenant);
    expect(next).toHaveBeenCalled();
    expect(res.status).not.toHaveBeenCalled();
  });

  it('should return 500 if database throws an error', async () => {
    const { req, res, next } = makeMocks();

    req.headers = { 'x-api-key': 'some-key' };

    mockQuery.mockRejectedValueOnce(new Error('DB connection failed'));

    await tenantAuth(req, res, next);

    expect(res.status).toHaveBeenCalledWith(500);
    expect(next).not.toHaveBeenCalled();
  });

});