export const DEFAULT_POLICY = 'Proxies' as const

export const POLICY_GROUPS = ['Proxies', 'DIRECT'] as const

export const RULE_TYPES = [
  { key: 'DOMAIN-KEYWORD', label: 'DOMAIN-KEYWORD' },
  { key: 'DOMAIN-SUFFIX', label: 'DOMAIN-SUFFIX' },
  { key: 'PROCESS-NAME', label: 'PROCESS-NAME' },
  { key: 'PROCESS-NAME-REGEX', label: 'PROCESS-NAME-REGEX' },
] as const

export type PolicyGroup = (typeof POLICY_GROUPS)[number]
export type RuleDefinition = (typeof RULE_TYPES)[number]
export type RuleType = RuleDefinition['key']
export type RuleInputs = Record<RuleType, string>
export type InputsByPolicy = Record<PolicyGroup, RuleInputs>

const DEFAULT_INPUTS: RuleInputs = {
  'DOMAIN-KEYWORD': 'chatgpt',
  'DOMAIN-SUFFIX': 'chatgpt.com',
  'PROCESS-NAME': 'ChatGPT',
  'PROCESS-NAME-REGEX': 'Codex.*',
}

export function generateYaml(inputsByPolicy: InputsByPolicy): string {
  const rules: string[] = []

  for (const type of RULE_TYPES) {
    for (const policy of POLICY_GROUPS) {
      const values = inputsByPolicy[policy][type.key]
        .split('\n')
        .map((value) => value.trim())
        .filter((value) => value.length > 0)

      for (const value of values) {
        rules.push(`${type.key},${value},${policy}`)
      }
    }
  }

  const prependLines = rules
    .map((rule) => `  - '${escapeSingleQuotedYaml(rule)}'`)
    .join('\n')

  return `prepend:
${prependLines || '  []'}
append: []
delete: []`
}

function escapeSingleQuotedYaml(value: string): string {
  return value.replaceAll("'", "''")
}

export function sortLines(text: string): string {
  return text
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line.length > 0)
    .sort((left, right) =>
      left.toLowerCase().localeCompare(right.toLowerCase()),
    )
    .join('\n')
}

export function createEmptyInputsByPolicy(): InputsByPolicy {
  return Object.fromEntries(
    POLICY_GROUPS.map((policy) => [policy, createEmptyRuleInputs()]),
  ) as InputsByPolicy
}

export function createDefaultInputsByPolicy(): InputsByPolicy {
  const inputsByPolicy = createEmptyInputsByPolicy()
  inputsByPolicy[DEFAULT_POLICY] = { ...DEFAULT_INPUTS }
  return inputsByPolicy
}

export function isPolicyGroup(value: unknown): value is PolicyGroup {
  return POLICY_GROUPS.some((policy) => policy === value)
}

function createEmptyRuleInputs(): RuleInputs {
  return Object.fromEntries(
    RULE_TYPES.map((type) => [type.key, '']),
  ) as RuleInputs
}
