'use strict'

/**
 * @fileoverview Jest configuration for the API unit tier. A thin transformer
 * wraps ts-jest's ESM transform so specs load `@bymax-one/nest-config` through
 * its published `exports` map exactly as a runtime consumer would, while the
 * compiler-emitted decorator-metadata branch is marked ignorable (see
 * `jest-ts-transform.cjs`) so the four-metric coverage gate reflects real code.
 * Worker count is capped so suites stay memory-safe when run alongside sibling
 * packages, and the gate enforces 100% on every metric. Probes, the schema DTO
 * barrels, module wiring, and the bootstrap are excluded from collection: they
 * are exercised by the e2e tier's real process spawns and boot, not the unit
 * tier.
 * @layer tooling
 */

/** @type {import('jest').Config} */
module.exports = {
  moduleFileExtensions: ['js', 'json', 'ts'],
  rootDir: '.',
  roots: ['<rootDir>/src', '<rootDir>/test'],
  testRegex: '.*\\.spec\\.ts$',
  testPathIgnorePatterns: ['/node_modules/', '\\.e2e-spec\\.ts$'],
  transform: {
    '^.+\\.ts$': ['./jest-ts-transform.cjs', { useESM: true, tsconfig: 'tsconfig.spec.json' }],
  },
  extensionsToTreatAsEsm: ['.ts'],
  moduleNameMapper: {
    '^(\\.{1,2}/.*)\\.js$': '$1',
  },
  testEnvironment: 'node',
  maxWorkers: '50%',
  collectCoverageFrom: [
    'src/**/*.ts',
    '!src/**/*.spec.ts',
    '!src/**/*.module.ts',
    '!src/main.ts',
    '!src/**/dto/**',
    '!src/**/*.d.ts',
    '!src/library-probe.ts',
    '!src/access/inference.probe.ts',
  ],
  coverageReporters: ['text', 'text-summary', 'lcov'],
  coverageThreshold: {
    global: {
      branches: 100,
      lines: 100,
      functions: 100,
      statements: 100,
    },
  },
}
