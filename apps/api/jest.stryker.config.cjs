'use strict'

/**
 * @fileoverview Stryker-only Jest configuration for the API. A self-contained
 * replica of `jest.config.cjs` with three deltas: the test environment is
 * swapped for Stryker's instrumented node env so `coverageAnalysis: perTest`
 * maps every mutant to the tests covering it, the coverage thresholds are
 * dropped because Stryker measures mutation score rather than line coverage, and
 * the transform is plain ts-jest. The unit tier's decorator-metadata transformer
 * is intentionally not used here: it post-processes the compiled output to inject
 * Istanbul directives, which would perturb the source Stryker instruments with
 * its mutant switches. Stryker never reads Istanbul coverage, so plain ts-jest is
 * both correct and keeps every mutant switch intact for accurate kill detection.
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
  testEnvironment: '@stryker-mutator/jest-runner/jest-env/node',
}
