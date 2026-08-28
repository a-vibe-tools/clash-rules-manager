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
    } catch (error) {
      console.error('Failed to copy:', error)
    }
  }

  return (
    <button
      type="button"
      onClick={handleCopy}
      className={`action-button flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium text-white ${
        copied ? 'bg-green-500' : 'bg-blue-500 hover:bg-blue-600'
      }`}
    >
      {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
      {copied ? 'Copied' : 'Copy'}
    </button>
  )
}

export function PasteButton({ onPaste }: PasteButtonProps) {
  const [pasted, showPasted] = useTimedFeedback()

  const handlePaste = async () => {
    try {
      const text = await navigator.clipboard.readText()
      if (!text) return

      onPaste(text)
      showPasted()
    } catch (error) {
      console.error('Failed to paste:', error)
      const text = window.prompt('Paste YAML configuration:')
      if (!text) return

      onPaste(text)
      showPasted()
    }
  }

  return (
    <button
      type="button"
      onClick={handlePaste}
      className={`action-button flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium text-white ${
        pasted ? 'bg-green-500' : 'bg-gray-600 hover:bg-gray-700'
      }`}
    >
      {pasted ? (
        <Check className="h-4 w-4" />
      ) : (
        <ClipboardPaste className="h-4 w-4" />
      )}
      {pasted ? 'Pasted' : 'Paste Config'}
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
