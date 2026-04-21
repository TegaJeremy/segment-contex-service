import { ingestEvent, getRecentEventsForTenant } from '../services/eventService';
import { publishMessage } from '../config/pubsub';
import { getRecentEvents } from '../repositories/eventRepository';


jest.mock('../config/pubsub', () => ({
  publishMessage: jest.fn(),
}));


jest.mock('../repositories/eventRepository', () => ({
  getRecentEvents: jest.fn(),
}));

const mockPublish = publishMessage as jest.MockedFunction<typeof publishMessage>;
const mockGetRecentEvents = getRecentEvents as jest.MockedFunction<typeof getRecentEvents>;

const TENANT_ID = '00000000-0000-0000-0000-000000000001';

describe('eventService', () => {

  beforeEach(() => jest.clearAllMocks());

 

  it('should publish event to pubsub and return messageId and eventId', async () => {
    mockPublish.mockResolvedValueOnce('mock-message-id');

    const dto = {
      event_id: 'evt-abc-123',
      user_id: 'user-1',
      event_type: 'page_view',
      payload: { page: '/home' },
    };

    const result = await ingestEvent(dto, TENANT_ID);

   
    expect(result.messageId).toBe('mock-message-id');
    expect(result.eventId).toBe('evt-abc-123');

    expect(mockPublish).toHaveBeenCalledTimes(1);

    
    expect(mockPublish).toHaveBeenCalledWith(
      expect.any(String),
      expect.objectContaining({
        event_id: 'evt-abc-123',
        tenant_id: TENANT_ID,
        user_id: 'user-1',
        event_type: 'page_view',
      })
    );
  });

  it('should generate an event_id if client did not provide one', async () => {
    mockPublish.mockResolvedValueOnce('mock-message-id');

    const dto = {
      event_id: '',   
      user_id: 'user-1',
      event_type: 'purchase',
    };

    const result = await ingestEvent(dto, TENANT_ID);

       expect(result.eventId).toBeTruthy();
    expect(typeof result.eventId).toBe('string');
  });

  it('should throw if publishMessage fails', async () => {
    mockPublish.mockRejectedValueOnce(new Error('Pub/Sub unavailable'));

    const dto = {
      event_id: 'evt-fail',
      user_id: 'user-1',
      event_type: 'page_view',
    };

    await expect(ingestEvent(dto, TENANT_ID)).rejects.toThrow('Pub/Sub unavailable');
  });

  

  it('should return recent events for a tenant', async () => {
    const mockEvents = [
      { id: 'evt-1', tenant_id: TENANT_ID, user_id: 'user-1', event_type: 'purchase', payload: null, created_at: new Date() },
      { id: 'evt-2', tenant_id: TENANT_ID, user_id: 'user-2', event_type: 'page_view', payload: null, created_at: new Date() },
    ];

    mockGetRecentEvents.mockResolvedValueOnce(mockEvents);

    const result = await getRecentEventsForTenant(TENANT_ID);

    expect(result).toHaveLength(2);
    expect(mockGetRecentEvents).toHaveBeenCalledWith(TENANT_ID, 50);
  });

});