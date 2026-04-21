import express, { Application, Request, Response } from 'express';
import apiRouter from './routes/index';
import cors from 'cors'




export function createApp(): Application {
  const app = express();

  app.use(cors({
    origin: [
      'http://localhost:3000',
      'http://localhost:3001',
    ],
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'x-api-key'],
  }));


  app.use(express.json());

  app.use(express.urlencoded({ extended: true }));


  app.get('/health', (_req: Request, res: Response) => {
    res.status(200).json({
      status: 'ok',
      timestamp: new Date().toISOString(),
    });
  });


  app.use('/api', apiRouter);


  app.use((_req: Request, res: Response) => {
    res.status(404).json({
      success: false,
      error: 'Route not found',
    });
  });

  return app;
}