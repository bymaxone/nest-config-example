'use strict'

/**
 * @fileoverview Jest configuration for the API end-to-end tier. It runs only the
 * `*.e2e-spec.ts` boot smoke, kept separate from the unit tier so the two run
 * independently. The ts-jest ESM transform loads `@bymax-one/nest-config`
 * through its published `exports` map exactly as a runtime consumer would, and
 * the worker count is capped so the suite stays memory-safe.
 * @layer tooling
 */

/** @type {import('jest').Config} */
module.exports = {
  moduleFileExtensions: ['js', 'json', 'ts'],
  rootDir: '.',
  roots: ['<rootDir>/test'],
  testRegex: '.*\\.e2e-spec\\.ts$',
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
