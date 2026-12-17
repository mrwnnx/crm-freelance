import ts from 'typescript'
import { describe, expect, it } from 'vitest'

import { fr } from './fr'

/** Code source de l'application (hors tests et hors src/i18n). */
const sources = import.meta.glob<string>(['../**/*.{ts,tsx}', '!../**/*.test.{ts,tsx}', '!./**'], {
  query: '?raw',
  import: 'default',
  eager: true,
})

function valueAt(path: string[]): unknown {
  let value: unknown = fr
  for (const key of path) {
    if (typeof value !== 'object' || value === null) return undefined
    value = (value as Record<string, unknown>)[key]
  }
  return value
}

function accessChain(node: ts.Expression): { root: string; path: string[] } | null {
  const path: string[] = []
  let current = node
  while (ts.isPropertyAccessExpression(current)) {
    path.unshift(current.name.text)
    current = current.expression
  }
  return ts.isIdentifier(current) ? { root: current.text, path } : null
}

/** `texts.a.b` lus hors d'une fonction, qui ne sont pas des objets : ils resteraient figés. */
function frozenReads(file: string, code: string): string[] {
  const source = ts.createSourceFile(file, code, ts.ScriptTarget.Latest, true)
  const found: string[] = []
  // `const t = texts.pipeline` au niveau du module : `t.title` y est aussi une lecture figée.
  const aliases = new Map<string, string[]>([['texts', []]])
  for (const statement of source.statements) {
    if (!ts.isVariableStatement(statement)) continue
    for (const decl of statement.declarationList.declarations) {
      if (!ts.isIdentifier(decl.name) || !decl.initializer) continue
      const chain = accessChain(decl.initializer)
      if (chain && aliases.has(chain.root)) {
        aliases.set(decl.name.text, [...(aliases.get(chain.root) ?? []), ...chain.path])
      }
    }
  }
  const visit = (node: ts.Node, inFunction: boolean) => {
    const insideFunction = inFunction || ts.isFunctionLike(node)
    if (ts.isPropertyAccessExpression(node) && !ts.isPropertyAccessExpression(node.parent)) {
      const chain = accessChain(node)
      const prefix = chain && aliases.get(chain.root)
      if (chain && prefix && !insideFunction) {
        const path = [...prefix, ...chain.path]
        const value = valueAt(path)
        const isObject = typeof value === 'object' && value !== null && !Array.isArray(value)
        if (!isObject) {
          const { line } = source.getLineAndCharacterOfPosition(node.getStart())
          found.push(`${file}:${line + 1} texts.${path.join('.')}`)
        }
      }
    }
    ts.forEachChild(node, (child) => visit(child, insideFunction))
  }
  visit(source, false)
  return found
}

describe('textes et changement de langue', () => {
  it('aucun texte n’est lu au chargement d’un module', () => {
    expect(Object.keys(sources).length).toBeGreaterThan(50)
    const found = Object.entries(sources).flatMap(([file, code]) => frozenReads(file, code))
    expect(found).toEqual([])
  })
})
