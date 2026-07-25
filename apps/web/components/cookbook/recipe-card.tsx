/**
 * @fileoverview Renders one testing cookbook recipe: title, description, a
 * syntax-highlighted code block of its real source file, and a caption
 * linking to that file in the repository.
 * @layer components/cookbook
 */

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { highlightCode } from '@/lib/highlight-code'
import { cn } from '@/lib/utils'
import type { CookbookRecipe } from '@/lib/api-client'

/** Tailwind color classes per token kind, applied over the monospace block. */
const TOKEN_CLASS: Record<'comment' | 'string' | 'keyword' | 'plain', string> = {
  comment: 'italic text-[rgba(255,255,255,0.35)]',
  string: 'text-[#ffb37a]',
  keyword: 'text-[#7aa2ff]',
  plain: 'text-[rgba(255,255,255,0.8)]',
}

interface RecipeCardProps {
  readonly recipe: CookbookRecipe
}

/**
 * Render one cookbook recipe with its syntax-highlighted source.
 *
 * @param props - The component props.
 * @param props.recipe - The recipe to render.
 */
export function RecipeCard({ recipe }: RecipeCardProps) {
  const tokens = highlightCode(recipe.code)

  return (
    <Card>
      <CardHeader>
        {/* The recipe name is content, so it keeps its own case and weight
            rather than the muted section-label default. */}
        <CardTitle className="text-base normal-case tracking-tight text-[rgba(255,255,255,0.9)]">
          {recipe.title}
        </CardTitle>
        <p className="text-sm text-[rgba(255,255,255,0.5)]">{recipe.description}</p>
      </CardHeader>
      <CardContent className="flex flex-col gap-2">
        <pre className="max-h-[32rem] overflow-auto rounded-lg border border-[rgba(255,255,255,0.1)] bg-black/40 p-4 font-mono text-xs leading-relaxed">
          {tokens.map((token, index) => (
            // The token sequence is derived once from a fixed source string and
            // never reordered, so its position is a stable identity for this list.
            <span key={`${index}-${token.kind}`} className={cn(TOKEN_CLASS[token.kind])}>
              {token.text}
            </span>
          ))}
        </pre>
        <p className="font-mono text-xs text-[rgba(255,255,255,0.4)]">{recipe.filePath}</p>
      </CardContent>
    </Card>
  )
}
