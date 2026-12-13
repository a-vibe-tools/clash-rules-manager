import { Check, ClipboardPaste, Copy } from 'lucide-react'
import { useCallback, useEffect, useRef, useState } from 'react'

const FEEDBACK_DURATION_MS = 2000

interface CopyButtonProps {
  text: string
}

interface PasteButtonProps {
  onPaste: (text: string) => void
}

export function CopyButton({ text }: CopyButtonProps) {
  const [copied, showCopied] = useTimedFeedback()

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(text)
      showCopied()
    } catch {
      window.alert(
        'Copy failed. Select the YAML configuration and copy it manually.',
      )
    }
  }

  return (
    <button
      type="button"
      onClick={handleCopy}
      className="action-button action-primary min-w-24"
    >
      {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
      <span aria-live="polite">{copied ? 'Copied!' : 'Copy'}</span>
    </button>
  )
}

export function PasteButton({ onPaste }: PasteButtonProps) {
  const [pasted, showPasted] = useTimedFeedback()

  const handlePaste = async () => {
    let text
    try {
      text = await navigator.clipboard.readText()
    } catch {
      text = window.prompt('Paste YAML configuration:')
    }
    if (!text) return

    onPaste(text)
    showPasted()
  }

  return (
    <button
      type="button"
      onClick={handlePaste}
      className="action-button action-primary min-w-32"
    >
      {pasted ? (
        <Check className="h-4 w-4" />
      ) : (
        <ClipboardPaste className="h-4 w-4" />
      )}
      <span aria-live="polite">{pasted ? 'Pasted!' : 'Paste Config'}</span>
    </button>
  )
}

function useTimedFeedback(): readonly [boolean, () => void] {
  const [active, setActive] = useState(false)
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(
    () => () => {
      if (timerRef.current) clearTimeout(timerRef.current)
    },
    [],
  )

  const showFeedback = useCallback(() => {
    setActive(true)
    if (timerRef.current) clearTimeout(timerRef.current)
    timerRef.current = setTimeout(() => setActive(false), FEEDBACK_DURATION_MS)
  }, [])

  return [active, showFeedback] as const
}
