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

// generate a random user id OUTSIDE the component
// so it's not called during render
function getRandomUserId() {
  const num = Math.floor(Math.random() * 5) + 1;
  return 'demo-user-' + num;
}

export default function DashboardPage() {
  const [events, setEvents] = useState<Event[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const [lastRefresh, setLastRefresh] = useState<Date | null>(null);

  // use a ref to track if component is mounted
  // prevents state updates after unmount
  const mountedRef = useRef(true);

  // ── FETCH EVENTS ────────────────────────────
  // defined outside useEffect with useRef
  // to avoid the cascading renders warning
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

    // initial fetch
    fetchEventsRef.current();

    // poll every 3 seconds
    const interval = setInterval(() => {
      fetchEventsRef.current();
    }, 3000);

    return () => {
      mountedRef.current = false;
      clearInterval(interval);
    };
  }, []); // empty deps — only runs once on mount

  const handleRefresh = () => {
    fetchEventsRef.current();
  };

  // ── SEND TEST EVENT ─────────────────────────
  const sendTestEvent = async (eventType: string) => {
    setSending(true);
    try {
      // generate random user outside render
      const userId = getRandomUserId();
      await ingestEvent({
        event_id: uuidv4(),
        user_id: userId,
        event_type: eventType,
        payload: { source: 'dashboard-demo' },
      });
      // fetch after sending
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
          <h1 className="text-2xl font-bold">Live Event Dashboard</h1>
          <p className="text-muted-foreground text-sm mt-1">
            Auto-refreshes every 3 seconds
            {lastRefresh && ` · Last updated ${lastRefresh.toLocaleTimeString()}`}
          </p>
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={handleRefresh}
          disabled={loading}
        >
          Refresh
        </Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Send Test Event</CardTitle>
          <CardDescription>
            Manually fire a test event to see it appear in the feed below
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex flex-wrap gap-2">
            {['page_view', 'button_click', 'purchase', 'sign_up'].map(type => (
              <Button
                key={type}
                variant="outline"
                size="sm"
                disabled={sending}
                onClick={() => sendTestEvent(type)}
              >
                {sending ? 'Sending...' : type}
              </Button>
            ))}
          </div>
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

          <div className="grid grid-cols-4 gap-4 px-4 py-2 text-xs font-medium text-muted-foreground border-b bg-muted/50">
            <span>User ID</span>
            <span>Event Type</span>
            <span>Payload</span>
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
              className={`grid grid-cols-4 gap-4 px-4 py-3 text-sm border-b last:border-0 hover:bg-muted/30 transition-colors ${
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
              <span className="text-muted-foreground text-xs truncate">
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