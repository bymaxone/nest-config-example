/**
 * @fileoverview The Testing Cookbook page: the repo's real testing recipes,
 * rendered with syntax highlighting and a file-path caption.
 * @layer app
 */

'use client'

import { useQuery } from '@tanstack/react-query'

import { RecipeCard } from '@/components/cookbook/recipe-card'
import { Card, CardContent } from '@/components/ui/card'
import { getCookbookRecipes } from '@/lib/api-client'

/** The `/dashboard/testing` route: the cookbook recipes rendered from real spec files. */
export default function TestingCookbookPage() {
  const recipes = useQuery({ queryKey: ['cookbook', 'recipes'], queryFn: getCookbookRecipes })

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-mono text-2xl font-semibold text-[rgba(255,255,255,0.9)]">
          Testing Cookbook
        </h1>
        <p className="text-sm text-[rgba(255,255,255,0.5)]">
          Real recipes from this repository&apos;s own spec files, not hand-copied snippets.
        </p>
      </div>

      {recipes.data !== undefined && (
        <div className="flex flex-col gap-4">
          {recipes.data.map((recipe) => (
            <RecipeCard key={recipe.id} recipe={recipe} />
          ))}
        </div>
      )}

      {recipes.isError && (
        <Card>
          <CardContent className="p-4 text-sm text-[rgba(255,255,255,0.5)]">
            Unable to load the testing cookbook recipes.
          </CardContent>
        </Card>
      )}
    </div>
  )
}
