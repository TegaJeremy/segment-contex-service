# Segment Context Service

A production-grade event-driven data platform that ingests user activity, processes it asynchronously, and generates AI-powered user personas.


# Overview

This system is designed to handle high-throughput event ingestion while maintaining data consistency, scalability, and tenant isolation.

It follows an event-driven architecture:

Client → API → Pub/Sub → Worker → PostgreSQL
                              ↓
                        Vertex AI (Gemini)
                              
Next.js Dashboard ← API

Key Features
High-throughput event ingestion
Asynchronous processing using Pub/Sub
AI-powered persona generation (after 50 events)
Multi-tenant data isolation
Idempotent event handling (no duplicates)
Real-time dashboard with live updates
Fully containerized local development setup


# Architecture Patterns Used

 Pattern                       | Where Used                                  

 **Monorepo**                  | Root project structure with shared packages 
 **Event-Driven Architecture** | API → Pub/Sub → Worker pipeline             
 **Producer–Consumer**         | API publishes, Worker consumes              
 **Clean Architecture**        | Controllers → Services → Repositories       
 **Repository Pattern**        | All database access                         
 **Middleware Pattern**        | Tenant authentication                       
 **Multi-Tenancy**             | `tenant_id` enforced in all queries         
 **Idempotency**               | Event inserts with `ON CONFLICT DO NOTHING` 
 **Background Worker**         | Event processing + AI generation            
 **Exponential Backoff**       | LLM retry logic                             
 **Mock/Real Toggle**          | LLM + Pub/Sub switching via env             
 **Connection Pooling**        | PostgreSQL (pg Pool)                        
 **Horizontal Scaling**        | API + Worker on Cloud Run   




# Tech Stack
Backend: Node.js + Express + TypeScript
Queue: Google Cloud Pub/Sub (emulated locally)
Database: PostgreSQL (Cloud SQL in production)
AI: Vertex AI (Gemini 1.5 Flash)- mocked
Frontend: Next.js + Tailwind CSS + shadcn/ui
Infrastructure: Docker + Google Cloud Run  


# How It Works (Simple Flow)

A client sends an event:

# 1- POST /api/events
# 2- The API:
Validates tenant via API key
Publishes event to Pub/Sub
Returns immediately (fast response)
# 3- The Worker:
Receives event from Pub/Sub
Saves it to PostgreSQL
Counts user events
# 4-When user reaches 50 events:
Worker fetches last 50 events
Sends them to AI (Gemini)
Receives structured persona JSON
Stores persona in database
# 5-The Dashboard:
Polls events every 3 seconds
Allows persona lookup by user


# Prerequisites

Node.js 18+
Docker + Docker Compose
npm 9+
Quick Start
1. Clone the repository
git clone <repo-url>
cd segment-context-service
2. Install dependencies
npm install
3. Start infrastructure
docker compose up -d

This starts:

PostgreSQL (port 5433)
Pub/Sub emulator (port 8085)
4. Start all services
npm run dev:api
npm run dev:worker
npm run dev:web

 Service          | URL                                            
 
 API              | [http://localhost:3001](http://localhost:3001) 
 Dashboard        | [http://localhost:3000](http://localhost:3000) |
 Pub/Sub Emulator | localhost:8085     



# Testing

bonous- run all at once from the base file
-npm run docker:up
-npm- run dev
-npm run test
-npm run test:coverage
this start up every service we have 

other methods of running the project
1-Run API tests
cd apps/api
npm test
2-Run Worker tests
cd apps/worker
npm test
3-Coverage
npm run test:coverage
API Reference

<!-- All endpoints require: -->

x-api-key: dev-api-key-12345
POST /api/events

Ingest an event.

{
  "event_id": "uuid",
  "user_id": "user-123",
  "event_type": "page_view",
  "payload": { "page": "/home" }
}

Response:

202 Accepted
GET /api/events

Fetch recent events.

GET /api/events?limit=50
GET /api/personas/:userId

Fetch user persona.

Requires at least 50 events

Data Consistency Strategy

This system guarantees:

No duplicate events
Safe retries
Eventual persona generation
How?

Events use:

ON CONFLICT DO NOTHING

Personas use:

UPSERT (INSERT ... ON CONFLICT UPDATE)
Pub/Sub ensures message redelivery on failure                            



 Scenario                   | Outcome                          
 
 Worker crashes before save | Event retried → saved once       
 Crash after save           | Safe — next event triggers logic 
 LLM fails                  | Retry with exponential backoff   
 All retries fail           | Mark persona as `failed`    

 
 # Project Structure     
 segment-context-service/
├── apps/
│   ├── api/        # Express API
│   ├── worker/     # Background processor
│   └── web/        # Next.js dashboard
├── packages/
│   ├── db/         # Shared DB logic
│   └── types/      # Shared types
├── docker-compose.yml
├── README.md
├── SYSTEM_DESIGN.md
└── AI_JOURNEY.md

Environment Variables
API (apps/api/.env)

PORT=3001
DB_HOST=localhost
DB_PORT=5433
DB_NAME=segmentdb
DB_USER=postgres
DB_PASSWORD=postgres
PUBSUB_EMULATOR_HOST=localhost:8085
PUBSUB_PROJECT_ID=local-project
PUBSUB_TOPIC_NAME=events-topic
USE_MOCK_PUBSUB=false
NODE_ENV=development


# Production Deployment (GCP)

In production, this system runs on Google Cloud Platform:

Components
Cloud Run
API service
Worker service
Cloud SQL
PostgreSQL database
Pub/Sub
Managed message broker
Vertex AI
Gemini model for persona generation
Deployment Steps
Create Cloud SQL instance
Create Pub/Sub topic + subscription
Build Docker images
Push to Google Container Registry
Deploy API + Worker to Cloud Run
Configure environment variables
Enable Vertex AI
Why This Design?

This system was built to demonstrate:

Real-world backend architecture
Event-driven thinking
Fault tolerance
Scalability
Clean code structure
Final Note

This is not just a CRUD app, it is a distributed system.

It handles:

async processing
retries
failure recovery
scaling
data consistency

These are the exact problems real production systems solve.
