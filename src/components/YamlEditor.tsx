import { useEffect, useRef, useState, type UIEvent } from 'react'
import { highlightYaml } from '../lib/highlight-yaml.ts'

const HIGHLIGHT_DELAY_MS = 150
const MIN_EDITOR_HEIGHT_PX = 200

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
  const height = Math.max(MIN_EDITOR_HEIGHT_PX, lineCount * 24 + 32)
  const html = highlighted.code === code ? highlighted.html : ''

  const handleScroll = (event: UIEvent<HTMLTextAreaElement>) => {
    const highlightedContent = highlightedContentRef.current
    if (!highlightedContent) return

    const { scrollLeft, scrollTop } = event.currentTarget
    highlightedContent.style.transform = `translate(${-scrollLeft}px, ${-scrollTop}px)`
  }

  return (
    <div
      className="relative overflow-hidden rounded-lg bg-[#24292e]"
      style={{ height }}
    >
      <div
        className="pointer-events-none absolute inset-0 overflow-hidden p-4"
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
        value={code}
        onChange={(event) => {
          userEditedCodeRef.current = event.target.value
          onChange(event.target.value)
        }}
        onScroll={handleScroll}
        className="absolute inset-0 h-full w-full resize-none overflow-auto whitespace-pre bg-transparent p-4 font-mono text-sm leading-6 text-transparent outline-none"
        style={{ caretColor: '#fff' }}
        aria-label="YAML Configuration"
        spellCheck={false}
        wrap="off"
      />
    </div>
  )
}
