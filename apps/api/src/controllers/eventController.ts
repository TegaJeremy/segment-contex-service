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


const sseClients = new Map<string, Response[]>();


export function broadcastToTenant(tenantId: string, event: Event) {
  const clients = sseClients.get(tenantId) || [];
  const data = `data: ${JSON.stringify(event)}\n\n`;
  clients.forEach(client => {
    try {
      client.write(data);
    } catch (_err) {
      
    }
  });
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
          error: 'event_id must be a valid UUID',
        };
        res.status(400).json(response);
        return;
      }

      const result = await ingestEvent(dto, tenantId);

      
      broadcastToTenant(tenantId, {
        id: result.eventId,
        tenant_id: tenantId,
        user_id: dto.user_id,
        event_type: dto.event_type,
        payload: dto.payload || null,
        created_at: new Date(),
      });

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

 
  async stream(req: Request, res: Response): Promise<void> {
    const tenantId = getTenantId(req);

   
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');
    res.setHeader('X-Accel-Buffering', 'no');
    res.flushHeaders();

  
    res.write('data: {"type":"connected"}\n\n');

    
    const clients = sseClients.get(tenantId) || [];
    clients.push(res);
    sseClients.set(tenantId, clients);

    console.log(`[SSE] Client connected for tenant ${tenantId}`);

    
    const keepAlive = setInterval(() => {
      res.write('data: {"type":"ping"}\n\n');
    }, 30000);

    
    req.on('close', () => {
      clearInterval(keepAlive);
      const remaining = (sseClients.get(tenantId) || [])
        .filter(client => client !== res);
      sseClients.set(tenantId, remaining);
      console.log(`[SSE] Client disconnected for tenant ${tenantId}`);
    });
  },
};