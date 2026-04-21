import { Request, Response } from 'express';
import { ApiResponse, Persona } from '@segment/types';
import { getPersona } from '../services/personaService';

export const personaController = {


  async getByUserId(req: Request, res: Response): Promise<void> {
    try {
      const tenantId = req.tenant!.id;

      const { userId } = req.params;

      if (!userId) {
        const response: ApiResponse<null> = {
          success: false,
          error: 'userId is required',
        };
        res.status(400).json(response);
        return;
      }

      const persona = await getPersona(userId, tenantId);

      if (!persona) {
        const response: ApiResponse<null> = {
          success: false,
          error: 'Persona not found for this user',
        };
        res.status(404).json(response);
        return;
      }

      const response: ApiResponse<Persona> = {
        success: true,
        data: persona,
      };
      res.status(200).json(response);

    } catch (err) {
      console.error('[personaController.getByUserId] error:', err);
      const response: ApiResponse<null> = {
        success: false,
        error: 'Failed to fetch persona',
      };
      res.status(500).json(response);
    }
  },
};