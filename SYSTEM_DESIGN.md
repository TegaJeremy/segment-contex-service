# System Design — Segment Context Service
Architecture Overview

At a high level, the system follows an event-driven architecture:

Client
  │
  │  POST /api/events
  ▼
API (Express / Cloud Run)
  - validates tenant via API key
  - publishes event to Pub/Sub
  ▼
Pub/Sub (message queue)
  ▼
Worker Service
  - processes events
  - stores in PostgreSQL
  - triggers persona generation after threshold
  ▼
PostgreSQL (Cloud SQL)
  - tenants
  - events
  - personas

Frontend (Next.js)
  - polls events
  - fetches personas
  - displays dashboard

The main idea is decoupling ingestion from processing:
    -API stays fast and responsive
    -Worker handles heavy and retryable logic asynchronously

# Core Design Patterns Used

Pattern	       -          Where It’s Used	          -              Why It Matters

Monorepo        -	     Root structure (apps/*, packages/*)	-    Shared code (types, DB) and easier coordination

Event-Driven
 Architecture	-        API → Pub/Sub → Worker	                 -   Enables async processing and scalability

Producer–Consumer    -   API (producer), Worker (consumer)	S     -   mooth handling of traffic spikes

Clean Architecture   -  	Controllers → Services → Repositories  - Separation of concerns and testability

Multi-Tenancy	    -       All DB tables and queries	          -    Strong data isolation

Idempotency         -   	Event inserts	                        -  Prevents duplicate data on retries

Repository Pattern	 -       DB layer	                            -  Centralized SQL logic

Middleware Pattern   -  	Tenant auth	Injects tenant           -      context safely

Background Worker	   -    Event processing	                  -      Offloads heavy work from API

Exponential Backoff	  -     LLM retries	                        -         Handles transient failures

Mock / Real Toggle	 -      LLM integration                    -     	Easier local development

Connection Pooling	   -     PostgreSQL                       -      	Efficient DB usage

Horizontal Scaling	   -      API + Worker	                    -        Handles high traffic automatically

Eventual Consistency -        Persona generation	         -           Trades immediacy for reliability

Upsert Pattern	    -         Persona writes	            -            Ensures single correct record


# N+1 Query Risks
What is N+1?

N+1 happens when:

You fetch a list (1 query)
Then run additional queries per item (N queries)

This can slow systems down at scale.

Worker Processing

Per event, the worker performs:

Insert event → 1 query
Count events → 1 query
Fetch last 50 events (if needed) → 1 query
Upsert persona (if needed) → 1 query

This is O(1) per message, not dependent on dataset size.

Why it's safe:

No loops over result sets
Predictable query count
Workers scale horizontally
Dashboard API
Single query returns last 50 events
No N+1 risk


enant Authentication

Each request:

SELECT * FROM tenants WHERE api_key = ?

# Potential improvement:

Add Redis caching for API key lookups
    - Horizontal Scaling Strategy
API Layer
Stateless (no in-memory dependency)
Scales automatically on Cloud Run
Handles traffic spikes easily
Worker Layer
Scales based on Pub/Sub backlog
Multiple workers can process same user safely

Why safe:

Idempotent inserts
Upsert guarantees consistency
Database Layer
PostgreSQL with indexing
Can add:
Read replicas
Table partitioning
Connection pooling

   - Failure Handling & Data Consistency

System is designed to recover from failures automatically.

Scenario A - Crash before insert
Message redelivered
Insert retried
Duplicate ignored

 Safe

Scenario B  -Crash before LLM
Event already saved
Next event triggers retry

 Safe

Scenario C - Crash after LLM
LLM may run again
Persona overwritten via upsert

 Safe

Scenario D — LLM fails completely
Retries with backoff
Marked as failed
Next event retries

 Eventually consistent

Consistency Model
Events → strong consistency
Personas → eventual consistency

     -Tenant Isolation

All queries include tenant_id:

SELECT * FROM events
WHERE user_id = $1 AND tenant_id = $2

Important design:

tenant_id is resolved server-side
Never trusted from client input

This prevents cross-tenant data access.

# Technology Decisions
Area	Choice	Reason
Messaging	Pub/Sub	Managed, scalable
Database	PostgreSQL	Strong consistency + JSON support
API	Node.js	Fast and async-friendly
Worker	Node.js	Shared ecosystem
Frontend	Next.js	Fast UI + good DX
Auth	API Key	Simple and effective
LLM	Gemini	Fast structured output
Deployment	Cloud Run	Auto-scaling serverless
Final Thoughts

This system is built around a few key ideas:

Decoupling → API vs Worker
Idempotency → Safe retries
Scalability → Horizontal everywhere
Simplicity → Minimal but extensible

It’s designed to handle growth without adding unnecessary complexity.