/**
 * @fileoverview The read-only HTTP surface for the testing cookbook. A single
 * parameterless GET returns the curated recipes, so there is no request DTO;
 * documentation is JSDoc, matching the family convention of no Swagger.
 * @layer Controller
 */

import { Controller, Get, Inject } from '@nestjs/common'

import type { CookbookRecipe } from './testing-cookbook.service.js'
import { TestingCookbookService } from './testing-cookbook.service.js'

/**
 * Serves the testing cookbook's recipes.
 */
@Controller('cookbook')
export class TestingCookbookController {
  public constructor(
    @Inject(TestingCookbookService) private readonly service: TestingCookbookService,
  ) {}

  /**
   * Return the curated testing recipes.
   *
   * @returns The recipes in curated order.
   */
  @Get('recipes')
  public getRecipes(): readonly CookbookRecipe[] {
    return this.service.getRecipes()
  }
}
