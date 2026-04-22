const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3002';
const API_KEY = process.env.NEXT_PUBLIC_API_KEY || 'dev-api-key-12345';

async function apiFetch<T>(path: string, options?: RequestInit): Promise<T> {
  const res = await fetch(`${API_URL}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': API_KEY,
      ...options?.headers,
    },
  });

  const data = await res.json();

  if (!res.ok) {
    throw new Error(data.error || 'API request failed');
  }

  return data;
}

export interface Event {
  id: string;
  tenant_id: string;
  user_id: string;
  event_type: string;
  payload: Record<string, unknown> | null;
  created_at: string;
}

export interface Persona {
  id: string;
  user_id: string;
  persona_label: string | null;
  summary: string | null;
  raw_response: {
    label: string;
    summary: string;
    traits: string[];
    risk_level: 'low' | 'medium' | 'high';
  } | null;
  generated_at: string;
  status: 'pending' | 'done' | 'failed';
}

export async function getEvents(limit = 50): Promise<Event[]> {
  const res = await apiFetch<{ success: boolean; data: Event[] }>(
    `/api/events?limit=${limit}`
  );
  return res.data || [];
}

export async function getPersona(userId: string): Promise<Persona | null> {
  try {
    const res = await apiFetch<{ success: boolean; data: Persona }>(
      `/api/personas/${userId}`
    );
    return res.data || null;
  } catch (_err) {
    return null;
  }
}

export async function ingestEvent(event: {
  event_id: string;
  user_id: string;
  event_type: string;
  payload?: Record<string, unknown>;
}): Promise<void> {
  await apiFetch('/api/events', {
    method: 'POST',
    body: JSON.stringify(event),
  });
}

export function createEventStream(
  onEvent: (event: Event) => void,
  onConnected: () => void,
  onDisconnected: () => void
): () => void {
  let source: EventSource | null = null;
  let retryTimeout: ReturnType<typeof setTimeout> | null = null;
  let closed = false;

  function connect() {
    if (closed) return;

    const url = `${API_URL}/api/events/stream?api_key=${API_KEY}`;
    source = new EventSource(url);

    source.onopen = () => {
      console.log('[SSE] Connected');
      onConnected();
    };

    source.onmessage = (msg) => {
      try {
        const data = JSON.parse(msg.data);
        if (data.type === 'connected' || data.type === 'ping') return;
        onEvent(data as Event);
      } catch (_err) {
        
      }
    };

    source.onerror = () => {
      source?.close();
      source = null;
      onDisconnected();

      if (!closed) {
        
        retryTimeout = setTimeout(connect, 3000);
      }
    };
  }

  connect();

 
  return () => {
    closed = true;
    if (retryTimeout) clearTimeout(retryTimeout);
    source?.close();
  };
}