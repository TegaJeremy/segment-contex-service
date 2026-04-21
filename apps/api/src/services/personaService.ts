import { Persona } from '@segment/types';
import { getPersonaByUser } from '../repositories/personaRepository';


export async function getPersona(
  userId: string,
  tenantId: string
): Promise<Persona | null> {
  return getPersonaByUser(userId, tenantId);
}