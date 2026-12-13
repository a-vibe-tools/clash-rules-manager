import { useEffect, useRef, useState, type UIEvent } from 'react'
import { highlightYaml } from '../lib/highlight-yaml.ts'

const HIGHLIGHT_DELAY_MS = 150

interface YamlEditorProps {
  code: string
  onChange: (code: string) => void
}

export function YamlEditor({ code, onChange }: YamlEditorProps) {
  const [highlighted, setHighlighted] = useState({ code: '', html: '' })
  const highlightedContentRef = useRef<HTMLDivElement>(null)
  const userEditedCodeRef = useRef<string | null>(null)

  useEffect(() => {
    const controller = new AbortController()
    const updateHighlight = () => {
      highlightYaml(code, controller.signal)
        .then((html) => {
          if (!controller.signal.aborted && html !== null) {
            setHighlighted({ code, html })
          }
        })
        .catch((error: unknown) => {
          if (!controller.signal.aborted) {
            console.error('Shiki highlight error:', error)
          }
        })
    }
    const isUserEdit = userEditedCodeRef.current === code
    userEditedCodeRef.current = null
    const timer = isUserEdit
      ? setTimeout(updateHighlight, HIGHLIGHT_DELAY_MS)
      : undefined

    if (!isUserEdit) updateHighlight()

    return () => {
      if (timer) clearTimeout(timer)
      controller.abort()
    }
  }, [code])

  const lineCount = code.split('\n').length
  const html = highlighted.code === code ? highlighted.html : ''

  const handleScroll = (event: UIEvent<HTMLTextAreaElement>) => {
    const highlightedContent = highlightedContentRef.current
    if (!highlightedContent) return

    const { scrollLeft, scrollTop } = event.currentTarget
    highlightedContent.style.transform = `translate(${-scrollLeft}px, ${-scrollTop}px)`
  }

  return (
    <div className="relative flex max-h-[70dvh] min-h-[18rem] flex-col overflow-hidden rounded-xl bg-[#24292e] focus-within:ring-2 focus-within:ring-blue-500 lg:max-h-full lg:min-h-[21rem] lg:self-start">
      <div
        className="pointer-events-none absolute inset-0 overflow-hidden p-4"
        inert
        aria-hidden="true"
      >
        <div ref={highlightedContentRef} className="min-w-max">
          {html ? (
            <div
              className="shiki-container"
              dangerouslySetInnerHTML={{ __html: html }}
            />
          ) : (
            <pre className="yaml-plain-code m-0 min-w-max whitespace-pre text-sm leading-6 text-gray-300">
              {code}
            </pre>
          )}
        </div>
      </div>
      <textarea
        rows={lineCount}
        value={code}
        onChange={(event) => {
          userEditedCodeRef.current = event.target.value
          onChange(event.target.value)
        }}
        onScroll={handleScroll}
        className="relative w-full grow resize-none overflow-auto bg-transparent p-4 text-sm leading-6 whitespace-pre text-transparent caret-white outline-none"
        aria-labelledby="yaml-heading"
        spellCheck={false}
        wrap="off"
      />
    </div>
  )
}
