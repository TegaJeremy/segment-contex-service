'use client';

import { useEffect, useState, useRef } from 'react';
import { getEvents, ingestEvent, Event } from '@/lib/api';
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
  const [lastRefresh, setLastRefresh] = useState<Date | null>(null);
  const [targetUserId, setTargetUserId] = useState('demo-user-1');

  const mountedRef = useRef(true);

  const fetchEventsRef = useRef(async () => {
    try {
      const data = await getEvents(50);
      if (mountedRef.current) {
        setEvents(data);
        setError(null);
        setLastRefresh(new Date());
      }
    } catch (_err) {
      if (mountedRef.current) {
        setError('Failed to fetch events. Is the API running?');
      }
    } finally {
      if (mountedRef.current) {
        setLoading(false);
      }
    }
  });

  useEffect(() => {
    mountedRef.current = true;
    fetchEventsRef.current();
    const interval = setInterval(() => {
      fetchEventsRef.current();
    }, 3000);
    return () => {
      mountedRef.current = false;
      clearInterval(interval);
    };
  }, []);

  const handleRefresh = () => {
    fetchEventsRef.current();
  };

  const sendTestEvent = async (eventType: string) => {
    setSending(true);
    try {
      await ingestEvent({
        event_id: uuidv4(),
        user_id: targetUserId.trim(),
        event_type: eventType,
        payload: { source: 'dashboard-demo' },
      });
      await fetchEventsRef.current();
    } catch (_err) {
      setError('Failed to send test event');
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="space-y-6">

      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold">Live Event Dashboard</h1>
          <p className="text-muted-foreground text-xs sm:text-sm mt-1">
            Auto-refreshes every 3 seconds
            {lastRefresh && ` · Last updated ${lastRefresh.toLocaleTimeString()}`}
          </p>
        </div>
        <Button variant="outline" size="sm" onClick={handleRefresh} disabled={loading}>
          Refresh
        </Button>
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
            Then search that user ID on the Personas page.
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
              }`}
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