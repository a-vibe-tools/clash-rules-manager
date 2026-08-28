import {
  DEFAULT_POLICY,
  POLICY_GROUPS,
  RULE_TYPES,
  createEmptyInputsByPolicy,
  generateYaml,
  isPolicyGroup,
  type InputsByPolicy,
  type PolicyGroup,
  type RuleInputs,
} from './rules.ts'

export const STORAGE_KEY = 'clash-rules-config:v2'
export const LEGACY_STORAGE_KEY = 'clash-rules-config'

export interface StoredConfig {
  inputsByPolicy: InputsByPolicy
  selectedPolicy: PolicyGroup
  yaml: string
}

interface LegacyStoredConfig {
  inputs?: Partial<RuleInputs>
  policy?: PolicyGroup
}

export function loadSavedConfig(storage?: Storage): StoredConfig | null {
  try {
    const resolvedStorage = resolveStorage(storage)
    const saved = resolvedStorage.getItem(STORAGE_KEY)
    if (saved) {
      const normalized = parseSavedConfig(saved)
      if (normalized) return normalized
    }

    const legacySaved = resolvedStorage.getItem(LEGACY_STORAGE_KEY)
    if (!legacySaved) return null

    const migrated = migrateLegacyConfig(JSON.parse(legacySaved))
    if (!migrated) return null

    if (saveConfig(migrated, resolvedStorage)) {
      removeLegacyConfig(resolvedStorage)
    }
    return migrated
  } catch (error) {
    console.error('Failed to load saved config:', error)
    return null
  }
}

function parseSavedConfig(saved: string): StoredConfig | null {
  try {
    return normalizeSavedConfig(JSON.parse(saved))
  } catch (error) {
    console.error('Failed to parse saved config:', error)
    return null
  }
}

export function saveConfig(config: StoredConfig, storage?: Storage): boolean {
  try {
    resolveStorage(storage).setItem(STORAGE_KEY, JSON.stringify(config))
    return true
  } catch (error) {
    console.error('Failed to save config:', error)
    return false
  }
}

function resolveStorage(storage?: Storage): Storage {
  return storage ?? localStorage
}

function removeLegacyConfig(storage: Storage): void {
  try {
    storage.removeItem(LEGACY_STORAGE_KEY)
  } catch (error) {
    console.error('Failed to remove legacy config:', error)
  }
}

export function normalizeSavedConfig(saved: unknown): StoredConfig | null {
  if (!isRecord(saved)) return null

  const inputsByPolicy = createEmptyInputsByPolicy()
  const savedInputs = isRecord(saved.inputsByPolicy) ? saved.inputsByPolicy : {}

  for (const policy of POLICY_GROUPS) {
    const policyInputs = isRecord(savedInputs[policy])
      ? savedInputs[policy]
      : {}

    for (const type of RULE_TYPES) {
      const value = policyInputs[type.key]
      inputsByPolicy[policy][type.key] = typeof value === 'string' ? value : ''
    }
  }

  return {
    inputsByPolicy,
    selectedPolicy: isPolicyGroup(saved.selectedPolicy)
      ? saved.selectedPolicy
      : DEFAULT_POLICY,
    yaml:
      typeof saved.yaml === 'string'
        ? saved.yaml
        : generateYaml(inputsByPolicy),
  }
}

export function migrateLegacyConfig(saved: unknown): StoredConfig | null {
  if (!isRecord(saved)) return null

  const legacy = saved as LegacyStoredConfig
  const inputsByPolicy = createEmptyInputsByPolicy()
  const policy = isPolicyGroup(legacy.policy) ? legacy.policy : DEFAULT_POLICY
  const legacyInputs = isRecord(legacy.inputs) ? legacy.inputs : {}

  for (const type of RULE_TYPES) {
    const value = legacyInputs[type.key]
    inputsByPolicy[policy][type.key] = typeof value === 'string' ? value : ''
  }

  return {
    inputsByPolicy,
    selectedPolicy: policy,
    yaml: generateYaml(inputsByPolicy),
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}
