import type { ShikiTransformer } from 'shiki'

const transparentBackgroundTransformer: ShikiTransformer = {
  name: 'transparent-background',
  pre(node) {
    const style =
      typeof node.properties.style === 'string' ? node.properties.style : ''
    node.properties.style = `${style};background-color:transparent`
  },
}

export async function highlightYaml(
  code: string,
  signal?: AbortSignal,
): Promise<string | null> {
  if (signal?.aborted) return null

  const highlighter = await getHighlighter()
  if (signal?.aborted) return null

  return highlighter.codeToHtml(code, {
    lang: 'yaml',
    theme: 'github-dark',
    transformers: [transparentBackgroundTransformer],
  })
}

let highlighterPromise: ReturnType<typeof createYamlHighlighter> | undefined

function getHighlighter() {
  highlighterPromise ??= createYamlHighlighter().catch((error: unknown) => {
    highlighterPromise = undefined
    throw error
  })
  return highlighterPromise
}

async function createYamlHighlighter() {
  const [
    { createHighlighterCore },
    { createJavaScriptRegexEngine },
    { default: yaml },
    { default: githubDark },
  ] = await Promise.all([
    import('shiki/core'),
    import('shiki/engine/javascript'),
    import('@shikijs/langs/yaml'),
    import('@shikijs/themes/github-dark'),
  ])

  return createHighlighterCore({
    langs: [yaml],
    themes: [githubDark],
    engine: createJavaScriptRegexEngine(),
  })
}
