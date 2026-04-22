import { Request, Response } from 'express';
import { ApiResponse, Event, IngestEventDTO } from '@segment/types';
import { ingestEvent, getRecentEventsForTenant } from '../services/eventService';


function getTenantId(req: Request): string {
  return req.tenant!.id;
}

function isValidUUID(str: string): boolean {
  const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  return uuidRegex.test(str);
}

export const eventController = {


  async ingest(req: Request, res: Response): Promise<void> {
    try {
    
       const tenantId = getTenantId(req); 
      const dto = req.body as IngestEventDTO;
      if (!dto.user_id || !dto.event_type) {
        const response: ApiResponse<null> = {
          success: false,
          error: 'user_id and event_type are required',
        };
        res.status(400).json(response);
        return;
      }

      if (dto.event_id && !isValidUUID(dto.event_id)) {
        const response: ApiResponse<null> = {
          success: false,
          error: 'event_id must be a valid UUID (e.g. 550e8400-e29b-41d4-a716-446655440000)',
        };
        res.status(400).json(response);
        return;
      }
      const result = await ingestEvent(dto, tenantId);

     
      const response: ApiResponse<typeof result> = {
        success: true,
        data: result,
        message: 'Event received and queued for processing',
      };
      res.status(202).json(response);

    } catch (err) {
      console.error('[eventController.ingest] error:', err);
      const response: ApiResponse<null> = {
        success: false,
        error: 'Failed to ingest event',
      };
      res.status(500).json(response);
    }
  },


  async list(req: Request, res: Response): Promise<void> {
    try {
      const tenantId = getTenantId(req); 
      const limit = req.query.limit
        ? parseInt(req.query.limit as string, 10)
        : 50;

      const events = await getRecentEventsForTenant(tenantId, limit);

      const response: ApiResponse<Event[]> = {
        success: true,
        data: events,
      };
      res.status(200).json(response);

    } catch (err) {
      console.error('[eventController.list] error:', err);
      const response: ApiResponse<null> = {
        success: false,
        error: 'Failed to fetch events',
      };
      res.status(500).json(response);
    }
  },
};