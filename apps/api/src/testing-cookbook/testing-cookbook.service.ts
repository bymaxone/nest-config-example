/**
 * @fileoverview Serves the testing cookbook's recipes, each sourced from this
 * repository's own real spec files rather than a hand-copied snippet, so the
 * dashboard always renders exactly the code that runs in CI. Recipe file paths
 * are resolved relative to `process.cwd()`, matching this package's other
 * cwd-relative tooling (`.env.example` loading in the `dev` script): both the
 * compiled process (`pnpm --filter api run start`) and the unit test process
 * (`pnpm --filter api test`) run with the package directory as their working
 * directory, so the same relative paths resolve in either context.
 * @layer Service
 */

import { readFileSync } from 'node:fs'
import { join } from 'node:path'

import { Injectable } from '@nestjs/common'

/** One cookbook recipe: its metadata plus the real source file it renders. */
export interface CookbookRecipe {
  /** Stable identifier for the recipe. */
  readonly id: string
  /** Short human-readable title. */
  readonly title: string
  /** What the recipe demonstrates. */
  readonly description: string
  /** The repo-relative path of the source file the recipe renders, for the UI's file-link caption. */
  readonly filePath: string
  /** The full text of the source file, rendered verbatim. */
  readonly code: string
}

/** One recipe's static metadata and the package-relative file it is sourced from. */
interface RecipeSource {
  readonly id: string
  readonly title: string
  readonly description: string
  readonly relativePath: string
}

/**
 * The three recipes spec §12.5 curates, each pointing at a real spec file in
 * this package rather than a duplicated snippet.
 */
const RECIPE_SOURCES: readonly RecipeSource[] = [
  {
    id: 'create-test-config',
    title: 'Build a service test with createTestConfig overrides',
    description:
      'Synthesizes a validated, frozen configuration from the real schema with selective ' +
      'overrides, so a unit suite exercises the same validate-and-freeze pipeline a running ' +
      'app does, without ever reading the process environment directly.',
    relativePath: 'src/access/access.service.spec.ts',
  },
  {
    id: 'config-testing-module',
    title: 'Wire configTestingModule into a TestingModule',
    description:
      'Registers the production BymaxConfigModule with a fully synthesized source inside a ' +
      'Nest TestingModule, proving the ./testing subpath resolves through the published ' +
      'package exports map.',
    relativePath: 'test/testing-subpath-probe.spec.ts',
  },
  {
    id: 'module-compilation-harness',
    title: 'Assert a validation failure with the module-compilation harness',
    description:
      'Compiles a Nest module with a deliberately broken source and asserts the structured, ' +
      'value-free BymaxConfigValidationError it rejects with, exercising the real ' +
      'registration path instead of a spawned probe.',
    relativePath: 'test/validation-error.e2e-spec.ts',
  },
]

/** Load one recipe's source file into its full response shape. */
function loadRecipe(source: RecipeSource): CookbookRecipe {
  const code = readFileSync(join(process.cwd(), source.relativePath), 'utf8').trimEnd()
  return {
    id: source.id,
    title: source.title,
    description: source.description,
    filePath: `apps/api/${source.relativePath}`,
    code,
  }
}

/**
 * Serves the testing cookbook's recipes, sourced from this repository's own spec files.
 */
@Injectable()
export class TestingCookbookService {
  /** Loaded once at construction: the recipe files are static within a running process. */
  private readonly recipes: readonly CookbookRecipe[] = RECIPE_SOURCES.map(loadRecipe)

  /**
   * Return the cookbook recipes.
   *
   * @returns The recipes in curated order, each carrying its real source file's text.
   */
  public getRecipes(): readonly CookbookRecipe[] {
    return this.recipes
  }
}
