'use client';

import { useEffect, useState, useRef } from 'react';
import { getEvents, ingestEvent, createEventStream, Event } from '@/lib/api';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { v4 as uuidv4 } from 'uuid';

function getEventBadgeVariant(eventType: string): 'default' | 'secondary' | 'outline' | 'destructive' {
  switch (eventType) {
    case 'purchase':     return 'default';
    case 'page_view':    return 'secondary';
    case 'button_click': return 'outline';
    case 'sign_up':      return 'default';
    default:             return 'outline';
  }
}

function formatDate(dateStr: string) {
  return new Date(dateStr).toLocaleTimeString('en-US', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
}

function EventRowSkeleton() {
  return (
    <div className="flex items-center gap-4 p-4 border-b">
      <Skeleton className="h-4 w-24" />
      <Skeleton className="h-4 w-32" />
      <Skeleton className="h-6 w-20" />
      <Skeleton className="h-4 w-16 ml-auto" />
    </div>
  );
}

export default function DashboardPage() {
  const [events, setEvents] = useState<Event[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const [connected, setConnected] = useState(false);
  const [targetUserId, setTargetUserId] = useState('demo-user-1');
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;

    getEvents(50).then(data => {
      if (mountedRef.current) {
        setEvents(data);
        setLoading(false);
      }
    }).catch(() => {
      if (mountedRef.current) {
        setError('Failed to fetch events. Is the API running?');
        setLoading(false);
      }
    });

    return () => {
      mountedRef.current = false;
    };
  }, []);

  useEffect(() => {
    const cleanup = createEventStream(
      (newEvent) => {
        if (mountedRef.current) {
          setEvents(prev => {
            const withoutOptimistic = prev.filter(e => e.id !== newEvent.id);
            return [newEvent, ...withoutOptimistic].slice(0, 50);
          });
          setError(null);
        }
      },
      () => { if (mountedRef.current) setConnected(true); },
      () => { if (mountedRef.current) setConnected(false); }
    );

    return () => { cleanup(); };
  }, []);

  const sendTestEvent = async (eventType: string) => {
    if (!targetUserId.trim()) return;
    setSending(true);
    setError(null);

    const optimisticEvent: Event = {
      id: uuidv4(),
      tenant_id: 'optimistic',
      user_id: targetUserId.trim(),
      event_type: eventType,
      payload: { source: 'dashboard-demo' },
      created_at: new Date().toISOString(),
    };

    setEvents(prev => [optimisticEvent, ...prev].slice(0, 50));

    try {
      await ingestEvent({
        event_id: optimisticEvent.id,
        user_id: targetUserId.trim(),
        event_type: eventType,
        payload: { source: 'dashboard-demo' },
      });
    } catch (_err) {
      setEvents(prev => prev.filter(e => e.id !== optimisticEvent.id));
      setError('Failed to send event. Please try again.');
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="space-y-6">

      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold">Live Event Dashboard</h1>
          <div className="flex items-center gap-2 mt-1">
            <div className={`w-2 h-2 rounded-full ${connected ? 'bg-green-500' : 'bg-yellow-500'}`} />
            <p className="text-muted-foreground text-xs sm:text-sm">
              {connected ? 'Connected, receiving events in real time' : 'Connecting...'}
            </p>
          </div>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Send Test Event</CardTitle>
          <CardDescription>
            Type a user ID and fire events to test persona generation
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="flex gap-2 items-center">
            <span className="text-sm text-muted-foreground shrink-0">User ID:</span>
            <input
              type="text"
              value={targetUserId}
              onChange={e => setTargetUserId(e.target.value)}
              placeholder="e.g. demo-user-1"
              className="border rounded px-3 py-1.5 text-sm flex-1 max-w-xs bg-background"
            />
          </div>
          <div className="flex flex-wrap gap-2">
            {['page_view', 'button_click', 'purchase', 'sign_up'].map(type => (
              <Button
                key={type}
                variant="outline"
                size="sm"
                disabled={sending || !targetUserId.trim()}
                onClick={() => sendTestEvent(type)}
              >
                {sending ? 'Sending...' : type}
              </Button>
            ))}
          </div>
          <p className="text-xs text-muted-foreground">
            Send 50+ events for the same user to trigger AI persona generation.
          </p>
        </CardContent>
      </Card>

      {error && (
        <div className="rounded-lg border border-destructive/50 bg-destructive/10 p-4 text-sm text-destructive">
          {error}
        </div>
      )}

      <Card>
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            Event Feed
            <Badge variant="secondary">{events.length} events</Badge>
          </CardTitle>
        </CardHeader>
        <CardContent className="p-0">

          <div className="grid grid-cols-3 sm:grid-cols-4 gap-2 sm:gap-4 px-4 py-2 text-xs font-medium text-muted-foreground border-b bg-muted/50">
            <span>User ID</span>
            <span>Event Type</span>
            <span className="hidden sm:block">Payload</span>
            <span className="text-right">Time</span>
          </div>

          {loading && (
            <div>
              {[...Array(5)].map((_, i) => <EventRowSkeleton key={i} />)}
            </div>
          )}

          {!loading && events.length === 0 && (
            <div className="py-12 text-center text-muted-foreground text-sm">
              No events yet. Send a test event above to get started.
            </div>
          )}

          {!loading && events.map((event, index) => (
            <div
              key={event.id}
              className={`grid grid-cols-3 sm:grid-cols-4 gap-2 sm:gap-4 px-4 py-3 text-sm border-b last:border-0 hover:bg-muted/30 transition-colors ${
                index === 0 ? 'bg-primary/5' : ''
              } ${event.tenant_id === 'optimistic' ? 'opacity-60' : ''}`}
            >
              <span className="font-mono text-xs truncate" title={event.user_id}>
                {event.user_id}
              </span>
              <span>
                <Badge variant={getEventBadgeVariant(event.event_type)}>
                  {event.event_type}
                </Badge>
              </span>
              <span className="hidden sm:block text-muted-foreground text-xs truncate">
                {event.payload
                  ? JSON.stringify(event.payload).slice(0, 40) + '...'
                  : '—'}
              </span>
              <span className="text-right text-muted-foreground text-xs">
                {formatDate(event.created_at)}
              </span>
            </div>
          ))}

        </CardContent>
      </Card>

    </div>
  );
}