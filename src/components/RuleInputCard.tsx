import { useEffect, useRef } from 'react'
import type { RuleDefinition, RuleType } from '../domain/rules.ts'

interface RuleInputCardProps {
  type: RuleDefinition
  value: string
  onChange: (type: RuleType, value: string) => void
}

export function RuleInputCard({ type, value, onChange }: RuleInputCardProps) {
  const textareaRef = useAutoResize(value)

  return (
    <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
      <label
        className="mb-2 block text-sm font-semibold text-gray-700"
        htmlFor={`rules-${type.key}`}
      >
        {type.label}
      </label>
      <textarea
        id={`rules-${type.key}`}
        ref={textareaRef}
        value={value}
        onChange={(event) => onChange(type.key, event.target.value)}
        className="min-h-[80px] w-full resize-none overflow-hidden rounded-lg border border-gray-300 bg-gray-50 px-3 py-2 text-sm focus:border-blue-500 focus:ring-2 focus:ring-blue-500"
      />
    </div>
  )
}

function useAutoResize(value: string) {
  const ref = useRef<HTMLTextAreaElement>(null)

  useEffect(() => {
    const textarea = ref.current
    if (!textarea) return

    textarea.style.height = 'auto'
    textarea.style.height = `${textarea.scrollHeight}px`
  }, [value])

  return ref
}
