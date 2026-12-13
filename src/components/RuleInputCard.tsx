import type { RuleDefinition, RuleType } from '../domain/rules.ts'

interface RuleInputCardProps {
  type: RuleDefinition
  value: string
  onChange: (type: RuleType, value: string) => void
}

export function RuleInputCard({ type, value, onChange }: RuleInputCardProps) {
  return (
    <div className="flex min-w-0 flex-col rounded-xl border border-gray-200 bg-white p-4">
      <label
        className="mb-2 block text-sm font-semibold text-gray-700"
        htmlFor={`rules-${type.key}`}
      >
        {type.label}
      </label>
      <textarea
        id={`rules-${type.key}`}
        rows={4}
        spellCheck={false}
        value={value}
        onChange={(event) => onChange(type.key, event.target.value)}
        className="max-h-[50dvh] min-h-[6.125rem] w-full flex-auto field-sizing-content resize-none overflow-y-auto rounded-lg border border-gray-300 bg-gray-50 px-3 py-2 text-sm text-gray-900 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/25 focus:outline-none lg:max-h-none"
      />
    </div>
  )
}
