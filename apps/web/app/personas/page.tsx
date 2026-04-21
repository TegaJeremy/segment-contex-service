'use client';

import { useState } from 'react';
import { getPersona, Persona } from '@/lib/api';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';

function getRiskBadgeVariant(risk: 'low' | 'medium' | 'high'): 'default' | 'secondary' | 'destructive' {
  switch (risk) {
    case 'low':    return 'default';
    case 'medium': return 'secondary';
    case 'high':   return 'destructive';
  }
}

function PersonaCard({ persona }: { persona: Persona }) {
  const raw = persona.raw_response;

  return (
    <div className="space-y-4">

      <div className="flex items-center gap-3">
        <Badge variant={persona.status === 'done' ? 'default' : 'secondary'}>
          {persona.status}
        </Badge>
        {persona.persona_label && (
          <span className="font-semibold text-lg">{persona.persona_label}</span>
        )}
      </div>

      {persona.summary && (
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-muted-foreground">Summary</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm">{persona.summary}</p>
          </CardContent>
        </Card>
      )}

      {raw && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm text-muted-foreground">Traits</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex flex-wrap gap-2">
                {raw.traits.map(trait => (
                  <Badge key={trait} variant="outline">{trait}</Badge>
                ))}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm text-muted-foreground">Risk Level</CardTitle>
            </CardHeader>
            <CardContent>
              <Badge variant={getRiskBadgeVariant(raw.risk_level)}>
                {raw.risk_level.toUpperCase()}
              </Badge>
            </CardContent>
          </Card>
        </div>
      )}

      <p className="text-xs text-muted-foreground">
        Generated at {new Date(persona.generated_at).toLocaleString()}
      </p>

    </div>
  );
}

function PersonaSkeleton() {
  return (
    <div className="space-y-4">
      <div className="flex gap-3">
        <Skeleton className="h-6 w-16" />
        <Skeleton className="h-6 w-40" />
      </div>
      <Skeleton className="h-24 w-full" />
      <div className="grid grid-cols-2 gap-4">
        <Skeleton className="h-20 w-full" />
        <Skeleton className="h-20 w-full" />
      </div>
    </div>
  );
}

export default function PersonasPage() {
  const [userId, setUserId] = useState('');
  const [persona, setPersona] = useState<Persona | null>(null);
  const [loading, setLoading] = useState(false);
  const [searched, setSearched] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSearch = async () => {
    if (!userId.trim()) return;

    setLoading(true);
    setSearched(true);
    setError(null);
    setPersona(null);

    try {
      const result = await getPersona(userId.trim());
      setPersona(result);
    } catch (_err) {
      setError('Failed to fetch persona. Is the API running?');
    } finally {
      setLoading(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') handleSearch();
  };

  return (
    <div className="space-y-6">

      <div>
        <h1 className="text-2xl font-bold">AI Personas</h1>
        <p className="text-muted-foreground text-sm mt-1">
          Search for a user to see their AI-generated behavioral profile
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Search User</CardTitle>
          <CardDescription>
            Enter a user ID to retrieve their persona.
            Users need 50+ events before a persona is generated.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex gap-2">
            <Input
              placeholder="e.g. demo-user-1"
              value={userId}
              onChange={e => setUserId(e.target.value)}
              onKeyDown={handleKeyDown}
              className="max-w-sm"
            />
            <Button
              onClick={handleSearch}
              disabled={loading || !userId.trim()}
            >
              {loading ? 'Searching...' : 'Search'}
            </Button>
          </div>
        </CardContent>
      </Card>

      {error && (
        <div className="rounded-lg border border-destructive/50 bg-destructive/10 p-4 text-sm text-destructive">
          {error}
        </div>
      )}

      {loading && (
        <Card>
          <CardContent className="pt-6">
            <PersonaSkeleton />
          </CardContent>
        </Card>
      )}

      {!loading && searched && !persona && !error && (
        <Card>
          <CardContent className="py-12 text-center text-muted-foreground text-sm">
            No persona found for{' '}
            <span className="font-mono font-medium">{userId}</span>.
            <br />
            This user may not have 50 events yet.
          </CardContent>
        </Card>
      )}

      {!loading && persona && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">
              Persona for <span className="font-mono">{userId}</span>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <PersonaCard persona={persona} />
          </CardContent>
        </Card>
      )}

    </div>
  );
}