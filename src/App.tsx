import { ArrowDownAZ, Check, RotateCcw, Trash2 } from 'lucide-react'
import { useCallback, useEffect, useRef, useState } from 'react'
import { CopyButton, PasteButton } from './components/ClipboardButtons.tsx'
import { RuleInputCard } from './components/RuleInputCard.tsx'
import { YamlEditor } from './components/YamlEditor.tsx'
import {
  DEFAULT_POLICY,
  POLICY_GROUPS,
  RULE_TYPES,
  createDefaultInputsByPolicy,
  createEmptyInputsByPolicy,
  generateYaml,
  sortLines,
  type PolicyGroup,
  type RuleType,
} from './domain/rules.ts'
import {
  loadSavedConfig,
  saveConfig,
  type StoredConfig,
} from './domain/storage.ts'

const FEEDBACK_DURATION_MS = 2000
const YAML_SYNC_DELAY_MS = 150
const GITHUB_ICON_URL = `${import.meta.env.BASE_URL}mdi--github.svg`

function App() {
  const [config, setConfig] = useState<StoredConfig>(createInitialConfig)
  const [formatted, setFormatted] = useState(false)
  const formatFeedbackTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const yamlSyncTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const yamlSyncRevision = useRef(0)

  const cancelPendingYamlSync = useCallback(() => {
    yamlSyncRevision.current += 1
    if (!yamlSyncTimer.current) return
    clearTimeout(yamlSyncTimer.current)
    yamlSyncTimer.current = null
  }, [])

  useEffect(
    () => () => {
      if (formatFeedbackTimer.current) {
        clearTimeout(formatFeedbackTimer.current)
      }
      cancelPendingYamlSync()
    },
    [cancelPendingYamlSync],
  )

  useEffect(() => {
    const handleGlobalPaste = async (event: ClipboardEvent) => {
      const activeElement = document.activeElement
      const isInputFocused =
        activeElement instanceof HTMLInputElement ||
        activeElement instanceof HTMLTextAreaElement
      if (isInputFocused) return

      const text = event.clipboardData?.getData('text')
      if (!text || !looksLikeYamlConfig(text)) return

      event.preventDefault()
      cancelPendingYamlSync()
      const revision = yamlSyncRevision.current

      try {
        const { parseYamlToInputs } = await loadYamlParser()
        const parsed = parseYamlToInputs(text)
        if (revision !== yamlSyncRevision.current) return

        setConfig((current) => ({
          ...current,
          inputsByPolicy: parsed,
          yaml: generateYaml(parsed),
        }))
      } catch {
        // Users can paste partial YAML without changing the current configuration.
      }
    }

    document.addEventListener('paste', handleGlobalPaste)
    return () => document.removeEventListener('paste', handleGlobalPaste)
  }, [cancelPendingYamlSync])

  useEffect(() => {
    saveConfig(config)
  }, [config])

  const handleInputChange = useCallback(
    (key: RuleType, value: string) => {
      cancelPendingYamlSync()
      setConfig((current) => {
        const inputsByPolicy = {
          ...current.inputsByPolicy,
          [current.selectedPolicy]: {
            ...current.inputsByPolicy[current.selectedPolicy],
            [key]: value,
          },
        }

        return {
          ...current,
          inputsByPolicy,
          yaml: generateYaml(inputsByPolicy),
        }
      })
    },
    [cancelPendingYamlSync],
  )

  const handlePolicyChange = useCallback((selectedPolicy: PolicyGroup) => {
    setConfig((current) => ({ ...current, selectedPolicy }))
  }, [])

  const handleYamlChange = useCallback(
    (yaml: string) => {
      cancelPendingYamlSync()
      setConfig((current) => ({ ...current, yaml }))
      const revision = yamlSyncRevision.current

      yamlSyncTimer.current = setTimeout(async () => {
        yamlSyncTimer.current = null

        try {
          const { parseYamlToInputs } = await loadYamlParser()
          const inputsByPolicy = parseYamlToInputs(yaml)
          if (revision !== yamlSyncRevision.current) return

          setConfig((current) =>
            current.yaml === yaml ? { ...current, inputsByPolicy } : current,
          )
        } catch {
          // Users can keep editing incomplete YAML without changing rule inputs.
        }
      }, YAML_SYNC_DELAY_MS)
    },
    [cancelPendingYamlSync],
  )

  const handleFormat = useCallback(() => {
    cancelPendingYamlSync()
    setConfig((current) => {
      const inputsByPolicy = createEmptyInputsByPolicy()

      for (const policy of POLICY_GROUPS) {
        for (const type of RULE_TYPES) {
          inputsByPolicy[policy][type.key] = sortLines(
            current.inputsByPolicy[policy][type.key],
          )
        }
      }

      return {
        ...current,
        inputsByPolicy,
        yaml: generateYaml(inputsByPolicy),
      }
    })

    setFormatted(true)
    if (formatFeedbackTimer.current) {
      clearTimeout(formatFeedbackTimer.current)
    }
    formatFeedbackTimer.current = setTimeout(
      () => setFormatted(false),
      FEEDBACK_DURATION_MS,
    )
  }, [cancelPendingYamlSync])

  const handleClear = useCallback(() => {
    if (
      !window.confirm(
        'Clear all rules in both Proxies and DIRECT? This cannot be undone.',
      )
    )
      return

    cancelPendingYamlSync()
    const inputsByPolicy = createEmptyInputsByPolicy()
    setConfig({
      inputsByPolicy,
      selectedPolicy: DEFAULT_POLICY,
      yaml: generateYaml(inputsByPolicy),
    })
  }, [cancelPendingYamlSync])

  const handleReset = useCallback(() => {
    cancelPendingYamlSync()
    setConfig(createDefaultConfig())
  }, [cancelPendingYamlSync])

  const { inputsByPolicy, selectedPolicy, yaml } = config

  return (
    <div className="min-h-screen bg-gray-50 lg:flex lg:h-dvh lg:flex-col">
      <header className="shrink-0 border-b border-gray-200 bg-white">
        <div className="mx-auto max-w-7xl px-4 py-3 sm:px-6">
          <div className="flex items-center justify-between gap-4">
            <h1 className="text-xl font-bold text-gray-900 sm:text-2xl">
              Clash Rules Manager
            </h1>
            <a
              href="https://github.com/a-vibe-tools/clash-rules-manager"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-gray-600 transition-colors hover:bg-gray-100 hover:text-gray-900"
              aria-label="Open GitHub repository"
              title="GitHub"
            >
              <img src={GITHUB_ICON_URL} alt="" className="h-6 w-6" />
            </a>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 lg:min-h-0 lg:flex-1">
        {/* Share the toolbar row, then let each panel size itself within the remaining space. */}
        <div className="grid grid-cols-1 gap-6 lg:h-full lg:grid-cols-2 lg:grid-rows-[auto_minmax(21rem,1fr)] lg:gap-y-4 xl:gap-x-8">
          <section
            className="grid min-w-0 gap-y-4 lg:row-span-2 lg:grid-rows-subgrid"
            aria-label="Rule inputs"
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <fieldset className="w-full min-[32rem]:w-auto">
                <legend className="sr-only">Target Policy Group</legend>
                <div className="flex h-9 rounded-lg bg-gray-200/80 p-1">
                  {POLICY_GROUPS.map((policy) => {
                    const isSelected = policy === selectedPolicy

                    return (
                      <button
                        key={policy}
                        type="button"
                        aria-pressed={isSelected}
                        onClick={() => handlePolicyChange(policy)}
                        className={`flex-1 rounded-md px-3 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-blue-600 ${
                          isSelected
                            ? 'bg-white text-gray-900 shadow-sm'
                            : 'text-gray-600 hover:text-gray-900'
                        }`}
                      >
                        {policy}
                      </button>
                    )
                  })}
                </div>
              </fieldset>

              <div className="flex w-full flex-wrap items-center justify-between gap-1 min-[32rem]:w-auto">
                <button
                  type="button"
                  onClick={handleReset}
                  className="action-button action-tertiary"
                  title="Reset"
                >
                  <RotateCcw className="h-4 w-4" />
                  Reset
                </button>
                <button
                  type="button"
                  onClick={handleClear}
                  className="action-button action-tertiary"
                  title="Clear"
                >
                  <Trash2 className="h-4 w-4" />
                  Clear
                </button>
                <PasteButton onPaste={handleYamlChange} />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:auto-rows-[minmax(10rem,auto)] lg:content-start">
              {RULE_TYPES.map((type) => (
                <RuleInputCard
                  key={type.key}
                  type={type}
                  value={inputsByPolicy[selectedPolicy][type.key]}
                  onChange={handleInputChange}
                />
              ))}
            </div>
          </section>

          <section
            className="grid min-w-0 gap-y-4 lg:row-span-2 lg:grid-rows-subgrid"
            aria-labelledby="yaml-heading"
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2
                id="yaml-heading"
                className="text-lg font-semibold text-gray-800"
              >
                YAML Configuration
              </h2>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleFormat}
                  className="action-button border border-gray-300 bg-white text-gray-700 hover:bg-gray-100"
                >
                  {formatted ? (
                    <Check className="h-4 w-4" />
                  ) : (
                    <ArrowDownAZ className="h-4 w-4" />
                  )}
                  <span aria-live="polite">
                    {formatted ? 'Formatted' : 'Format'}
                  </span>
                </button>
                <CopyButton text={yaml} />
              </div>
            </div>
            <YamlEditor code={yaml} onChange={handleYamlChange} />
          </section>
        </div>
      </main>
    </div>
  )
}

function createInitialConfig(): StoredConfig {
  return loadSavedConfig() ?? createDefaultConfig()
}

function createDefaultConfig(): StoredConfig {
  const inputsByPolicy = createDefaultInputsByPolicy()
  return {
    inputsByPolicy,
    selectedPolicy: DEFAULT_POLICY,
    yaml: generateYaml(inputsByPolicy),
  }
}

function looksLikeYamlConfig(text: string): boolean {
  return (
    text.includes('prepend:') ||
    /^\s*-\s*'(DOMAIN-KEYWORD|DOMAIN-SUFFIX|PROCESS-NAME|PROCESS-NAME-REGEX),/.test(
      text,
    )
  )
}

let yamlParserPromise:
  | Promise<typeof import('./domain/parse-yaml.ts')>
  | undefined

function loadYamlParser() {
  yamlParserPromise ??= import('./domain/parse-yaml.ts').catch(
    (error: unknown) => {
      yamlParserPromise = undefined
      throw error
    },
  )
  return yamlParserPromise
}

export default App
