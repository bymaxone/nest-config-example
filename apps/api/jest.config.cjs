'use strict'

/**
 * @fileoverview Jest configuration for the API test tier. The ts-jest ESM
 * transform lets specs load `@bymax-one/nest-config` through its published
 * `exports` map exactly as a runtime consumer would. Worker count is capped so
 * suites stay memory-safe when run alongside sibling packages. Coverage
 * thresholds are owned by the dedicated hardening configuration and are
 * intentionally absent here.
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
    '^.+\\.ts$': ['ts-jest', { useESM: true, tsconfig: 'tsconfig.spec.json' }],
  },
  extensionsToTreatAsEsm: ['.ts'],
  moduleNameMapper: {
    '^(\\.{1,2}/.*)\\.js$': '$1',
  },
  testEnvironment: 'node',
  maxWorkers: '50%',
}
