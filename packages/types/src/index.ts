export interface Tenant{
    id: string;
    name: string;
    api_key: string;
    created_at: Date;
}


export interface IngestEventDTO {
  event_id: string;        
  user_id: string;         
  event_type: string;      
  payload?: Record<string, unknown>; 
  created_at?: string;     
}

export interface Event {
  id: string;
  tenant_id: string;
  user_id: string;
  event_type: string;
  payload: Record<string, unknown> | null;
  created_at: Date;
}


export interface PersonaResponse {
  label: string;           
  summary: string;         
  traits: string[];        
  risk_level: 'low' | 'medium' | 'high';
}

export interface Persona {
  id: string;
  tenant_id: string;
  user_id: string;
  persona_label: string | null;
  summary: string | null;
  raw_response: PersonaResponse | null;
  generated_at: Date;
  status: 'pending' | 'done' | 'failed';
}

export interface Persona {
  id: string;
  tenant_id: string;
  user_id: string;
  persona_label: string | null;
  summary: string | null;
  raw_response: PersonaResponse | null;
  generated_at: Date;
  status: 'pending' | 'done' | 'failed';
}

export interface PubSubEventMessage {
  event_id: string;
  tenant_id: string;
  user_id: string;
  event_type: string;
  payload?: Record<string, unknown>;
  created_at: string;
}

export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
}