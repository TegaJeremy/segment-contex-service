import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

export default function Home() {
  return (
    <div className="flex flex-col items-center justify-center min-h-[60vh] gap-8">
      <div className="text-center space-y-3">
        <h1 className="text-4xl font-bold tracking-tight">
          Segment Context Service
        </h1>
        <p className="text-muted-foreground text-lg max-w-md">
          Real-time user event tracking with AI-powered persona generation
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 w-full max-w-2xl">
        <Card className="hover:shadow-md transition-shadow">
          <CardHeader>
            <CardTitle className="text-lg">Live Dashboard</CardTitle>
            <CardDescription>
              Monitor incoming user events in real time
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Link href="/dashboard">
              <Button className="w-full">View Dashboard</Button>
            </Link>
          </CardContent>
        </Card>

        <Card className="hover:shadow-md transition-shadow">
          <CardHeader>
            <CardTitle className="text-lg">AI Personas</CardTitle>
            <CardDescription>
              Search users and view their AI-generated profiles
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Link href="/personas">
              <Button variant="outline" className="w-full">View Personas</Button>
            </Link>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}