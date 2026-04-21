import { handlePubSubMessage } from '../handlers/pubsubHandler';
import { processEvent } from '../services/eventProcessingService';
import { Message } from '@google-cloud/pubsub';

jest.mock('../services/eventProcessingService', () => ({
  processEvent: jest.fn(),
}));

const mockProcessEvent = processEvent as jest.MockedFunction<typeof processEvent>;

// helper to make a fake Pub/Sub message
function makeMessage(data: object | string, id = 'msg-1') {
  const raw = typeof data === 'string' ? data : JSON.stringify(data);
  return {
    id,
    data: Buffer.from(raw),
    ack: jest.fn(),
    nack: jest.fn(),
  } as unknown as Message;
}

const validData = {
  event_id: 'evt-123',
  tenant_id: 'tenant-1',
  user_id: 'user-1',
  event_type: 'page_view',
  payload: {},
  created_at: new Date().toISOString(),
};

describe('pubsubHandler', () => {

  beforeEach(() => jest.clearAllMocks());

  it('should process a valid message and ack it', async () => {
    mockProcessEvent.mockResolvedValueOnce(undefined);
    const message = makeMessage(validData);

    await handlePubSubMessage(message);

    expect(mockProcessEvent).toHaveBeenCalledWith(validData);
    expect(message.ack).toHaveBeenCalled();
    expect(message.nack).not.toHaveBeenCalled();
  });

  it('should ack and skip if message JSON is malformed', async () => {
    const message = makeMessage('this is not json');

    await handlePubSubMessage(message);

    expect(mockProcessEvent).not.toHaveBeenCalled();
    expect(message.ack).toHaveBeenCalled();
  });

  it('should ack and skip if required fields are missing', async () => {
    // missing user_id and tenant_id
    const message = makeMessage({ event_id: 'evt-1' });

    await handlePubSubMessage(message);

    expect(mockProcessEvent).not.toHaveBeenCalled();
    expect(message.ack).toHaveBeenCalled();
  });

  it('should nack if processEvent throws', async () => {
    mockProcessEvent.mockRejectedValueOnce(new Error('DB error'));
    const message = makeMessage(validData);

    await handlePubSubMessage(message);

    expect(message.nack).toHaveBeenCalled();
    expect(message.ack).not.toHaveBeenCalled();
  });

});