import type { Config } from 'jest';
import path from 'path';

const config: Config = {
  preset: 'ts-jest',
  testEnvironment: 'node',
  testMatch: ['**/__tests__/**/*.test.ts'],
  rootDir: '.',
  roots: ['<rootDir>/src'],
  moduleNameMapper: {
    '^@segment/types$': path.resolve(__dirname, '../../packages/types/src/index.ts'),
    '^@segment/db$': path.resolve(__dirname, '../../packages/db/src/index.ts'),
  },
  transform: {
    '^.+\\.tsx?$': [
      'ts-jest',
      {
        tsconfig: {
          target: 'ES2020',
          module: 'commonjs',
          strict: true,
          esModuleInterop: true,
          skipLibCheck: true,
          resolveJsonModule: true,
          baseUrl: '.',
          paths: {
            '@segment/types': ['../../packages/types/src'],
            '@segment/db': ['../../packages/db/src'],
          },
        },
      },
    ],
  },
  collectCoverageFrom: [
    'src/**/*.ts',
    '!src/index.ts',
    '!src/services/llmService.ts',  // ← exclude from coverage threshold
  ],
  coverageReporters: ['text', 'lcov', 'html'],
  coverageDirectory: 'coverage',
  coverageThreshold: {
    global: {
      branches: 80,
      functions: 80,
      lines: 80,
      statements: 80,
    },
  },
};

export default config;