# Key Prompts I Used
1. System Architecture Design

I started by defining the  design of  the overall system:

"I need to build a multi-tenant event ingestion system that handles high concurrency without dropping events. The system must use Pub/Sub, PostgreSQL, and generate personas after 50 events. im stuck with the type of architecture to use, i have event driven architecture in mind, also i would like to use monoMonorepo where each folder are independent"

Outcome

This helped me shape the overall architecture:

API → Pub/Sub → Worker → Database pipeline
Separation of concerns between ingestion and processing
Initial schema design (tenants, events, personas)
Idempotency using client-generated UUIDs + database constraints


Why this mattered

This wasn’t just about code  it forced me to think through:

How to avoid dropped events under load
How to keep the system responsive using async processing
How to guarantee data consistency in a distributed setup
How to follow the the architecture rules especially Layered

2. Worker + Retry Logic

Next, I focused on the worker responsible for processing events and generating personas:

"Design a worker that consumes Pub/Sub messages, aggregates 50 events, calls an LLM, and includes retry logic with exponential backoff. "

Outcome

This led to:

A dedicated worker service
Retry logic for handling failures (e.g. rate limits)
A structured prompt for consistent LLM output
Status tracking (pending, done, failed) for persona generation

Why this mattered

Handling failure properly is one of the hardest parts of distributed systems.
This step helped me think through:

What happens if the worker crashes mid-process
How to safely retry without duplicating work
How to deal with unreliable external systems (LLMs)

3. Multi-Tenant Data Modeling

Finally, I focused on how to properly isolate tenant data:

"Outline a PostgreSQL schema for a multi-tenant system with strict isolation. Compare different approaches and implement one with proper indexing."

Outcome

I implemented:

tenant_id on every table
Composite indexes for key queries
Middleware to resolve tenant context from API keys

Why this mattered

Multi-tenancy affects almost every part of the system:

Security (data isolation)
Performance (query patterns)
Developer experience (avoiding mistakes)

This helped me choose a practical approach that balances simplicity and safety.

Where AI Was Wrong (And What I Learned)

While building the dashboard, I ran into an issue with React hooks.

The AI suggested using useCallback and including the function in the useEffect dependency array:

const fetchEvents = useCallback(async () => {
  const data = await getEvents(50);
  setEvents(data);
}, []);

useEffect(() => {
  fetchEvents();
  const interval = setInterval(fetchEvents, 3000);
  return () => clearInterval(interval);
}, [fetchEvents]);

Problem

This caused warnings about cascading renders in React (especially with stricter behavior in newer versions). It also introduced instability due to how dependencies were handled.

Fix

I refactored the logic to use useRef instead:

const fetchEventsRef = useRef(async () => {
  const data = await getEvents(50);
  setEvents(data);
});

useEffect(() => {
  fetchEventsRef.current();
  const interval = setInterval(() => fetchEventsRef.current(), 3000);
  return () => clearInterval(interval);
}, []);

I also moved Math.random() out of the render flow into a helper function.

Takeaway

AI can suggest patterns that are technically valid but not ideal in practice.
It’s important to understand the underlying behavior (in this case, React’s rendering model) and adjust accordingly.

How AI Helped Me

AI sped up development significantly, especially in areas that involve structure and repetition:

Quickly outlining system architecture
Generating boilerplate code
Suggesting test structures
Helping debug TypeScript issues
Writing initial documentation drafts

That said, the biggest value was in thinking through edge cases — especially around failure handling and data consistency.

Tools Used
Claude (Anthropic)
ChapGpt (openAi) for understanding contex
Architecture discussions
Code generation and review
Debugging
Documentation support
Final Notes

AI was a helpful assistant, but not a replacement for understanding.
I still had to:

Validate design decisions
Debug runtime issues
Refactor incorrect patterns
Ensure the system behaved correctly under real conditions