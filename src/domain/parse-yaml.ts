import { parse } from 'yaml'
import {
  POLICY_GROUPS,
  RULE_TYPES,
  createEmptyInputsByPolicy,
  isPolicyGroup,
  type InputsByPolicy,
  type PolicyGroup,
  type RuleType,
} from './rules.ts'

export function parseYamlToInputs(yamlContent: string): InputsByPolicy {
  const inputsByPolicy = createEmptyInputsByPolicy()
  const prepend = parsePrependRules(yamlContent)
  const grouped = createGroupedRuleValues()

  for (const rule of prepend) {
    const firstComma = rule.indexOf(',')
    const type = firstComma < 0 ? rule : rule.slice(0, firstComma)
    if (!isRuleType(type)) continue

    const lastComma = rule.lastIndexOf(',')
    if (firstComma <= 0 || lastComma <= firstComma + 1) {
      throw new Error('Malformed rule')
    }

    const value = rule.slice(firstComma + 1, lastComma)
    const policy = rule.slice(lastComma + 1)

    if (isPolicyGroup(policy)) grouped[policy][type].push(value)
  }

  for (const policy of POLICY_GROUPS) {
    for (const type of RULE_TYPES) {
      inputsByPolicy[policy][type.key] = grouped[policy][type.key].join('\n')
    }
  }

  return inputsByPolicy
}

function parsePrependRules(yamlContent: string): string[] {
  const config: unknown = parse(yamlContent)
  if (!isRecord(config)) throw new Error('Invalid YAML configuration')

  const { prepend, append, delete: deleted } = config
  if (
    !Array.isArray(prepend) ||
    !Array.isArray(append) ||
    !Array.isArray(deleted)
  ) {
    throw new Error('Incomplete YAML configuration')
  }

  if (!prepend.every((rule) => typeof rule === 'string')) {
    throw new Error('Malformed rule line')
  }

  return prepend
}

function createGroupedRuleValues(): Record<
  PolicyGroup,
  Record<RuleType, string[]>
> {
  return {
    Proxies: createEmptyRuleValueLists(),
    DIRECT: createEmptyRuleValueLists(),
  }
}

function createEmptyRuleValueLists(): Record<RuleType, string[]> {
  return {
    'DOMAIN-KEYWORD': [],
    'DOMAIN-SUFFIX': [],
    'PROCESS-NAME': [],
    'PROCESS-NAME-REGEX': [],
  }
}

function isRuleType(value: unknown): value is RuleType {
  return RULE_TYPES.some((type) => type.key === value)
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}
