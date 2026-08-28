import { describe, expect, it, vi } from 'vite-plus/test'
import { highlightYaml } from './highlight-yaml.ts'

describe('highlightYaml', () => {
  it('preserves code text that looks like a background style', async () => {
    const code = `prepend:
  - 'PROCESS-NAME-REGEX,background-color:red;,Proxies'
append: []
delete: []`

    const html = await highlightYaml(code)
    const renderedText = html?.replace(/<[^>]+>/g, '')

    expect(renderedText).toContain('background-color:red;')
  })

  it('skips work for an aborted request', async () => {
    const controller = new AbortController()
    controller.abort()

    await expect(
      highlightYaml('prepend: []', controller.signal),
    ).resolves.toBeNull()
  })

  it('retries initialization after the first attempt fails', async () => {
    vi.resetModules()
    const createHighlighterCore = vi
      .fn()
      .mockRejectedValueOnce(new Error('Initialization failed'))
      .mockResolvedValue({
        codeToHtml: () => '<pre>retry succeeded</pre>',
      })
    vi.doMock('shiki/core', () => ({ createHighlighterCore }))

    try {
      const { highlightYaml: isolatedHighlightYaml } =
        await import('./highlight-yaml.ts')

      await expect(isolatedHighlightYaml('first')).rejects.toThrow(
        'Initialization failed',
      )
      await expect(isolatedHighlightYaml('second')).resolves.toContain(
        'retry succeeded',
      )
      expect(createHighlighterCore).toHaveBeenCalledTimes(2)
    } finally {
      vi.doUnmock('shiki/core')
      vi.resetModules()
    }
  })
})
