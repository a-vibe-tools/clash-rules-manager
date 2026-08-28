import { describe, expect, it, vi } from 'vite-plus/test'
import {
  LEGACY_STORAGE_KEY,
  STORAGE_KEY,
  loadSavedConfig,
  migrateLegacyConfig,
  normalizeSavedConfig,
  saveConfig,
} from './storage.ts'

describe('normalizeSavedConfig', () => {
  it('normalizes partial v2 data and regenerates missing YAML', () => {
    const normalized = normalizeSavedConfig({
      inputsByPolicy: {
        Proxies: { 'DOMAIN-KEYWORD': 'chatgpt' },
      },
      selectedPolicy: 'Unsupported',
    })

    expect(normalized?.selectedPolicy).toBe('Proxies')
    expect(normalized?.inputsByPolicy.Proxies['DOMAIN-KEYWORD']).toBe('chatgpt')
    expect(normalized?.inputsByPolicy.DIRECT['DOMAIN-KEYWORD']).toBe('')
    expect(normalized?.yaml).toContain("- 'DOMAIN-KEYWORD,chatgpt,Proxies'")
  })

  it('rejects invalid top-level values', () => {
    expect(normalizeSavedConfig(null)).toBeNull()
    expect(normalizeSavedConfig('invalid')).toBeNull()
    expect(normalizeSavedConfig([])).toBeNull()
  })
})

describe('migrateLegacyConfig', () => {
  it('moves legacy inputs into their selected policy group', () => {
    const migrated = migrateLegacyConfig({
      policy: 'DIRECT',
      inputs: {
        'DOMAIN-SUFFIX': 'example.com',
        'PROCESS-NAME': 'Example',
      },
    })

    expect(migrated?.selectedPolicy).toBe('DIRECT')
    expect(migrated?.inputsByPolicy.DIRECT['DOMAIN-SUFFIX']).toBe('example.com')
    expect(migrated?.inputsByPolicy.DIRECT['PROCESS-NAME']).toBe('Example')
    expect(migrated?.inputsByPolicy.Proxies['DOMAIN-SUFFIX']).toBe('')
    expect(migrated?.yaml).toContain("- 'DOMAIN-SUFFIX,example.com,DIRECT'")
  })

  it('rejects invalid legacy values', () => {
    expect(migrateLegacyConfig(null)).toBeNull()
    expect(migrateLegacyConfig([])).toBeNull()
  })
})

describe('loadSavedConfig', () => {
  it('recovers legacy data when the current config is malformed or invalid', () => {
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {})

    try {
      for (const currentValue of ['{', JSON.stringify([])]) {
        const storage = createStorage({
          [STORAGE_KEY]: currentValue,
          [LEGACY_STORAGE_KEY]: JSON.stringify({
            policy: 'DIRECT',
            inputs: { 'DOMAIN-SUFFIX': 'example.com' },
          }),
        })

        const loaded = loadSavedConfig(storage)

        expect(loaded?.inputsByPolicy.DIRECT['DOMAIN-SUFFIX']).toBe(
          'example.com',
        )
        expect(storage.getItem(LEGACY_STORAGE_KEY)).toBeNull()
        expect(storage.getItem(STORAGE_KEY)).not.toBe(currentValue)
      }
    } finally {
      consoleError.mockRestore()
    }
  })

  it('handles unavailable browser storage without throwing', () => {
    const storageDescriptor = Object.getOwnPropertyDescriptor(
      globalThis,
      'localStorage',
    )
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {})
    Object.defineProperty(globalThis, 'localStorage', {
      configurable: true,
      get() {
        throw new Error('Storage access denied')
      },
    })

    try {
      expect(loadSavedConfig()).toBeNull()
      expect(saveConfig(normalizeSavedConfig({})!)).toBe(false)
    } finally {
      consoleError.mockRestore()
      if (storageDescriptor) {
        Object.defineProperty(globalThis, 'localStorage', storageDescriptor)
      } else {
        Reflect.deleteProperty(globalThis, 'localStorage')
      }
    }
  })

  it('removes the legacy value only after writing the migrated config', () => {
    const storage = createStorage({
      [LEGACY_STORAGE_KEY]: JSON.stringify({
        policy: 'DIRECT',
        inputs: { 'DOMAIN-SUFFIX': 'example.com' },
      }),
    })

    const loaded = loadSavedConfig(storage)

    expect(loaded?.inputsByPolicy.DIRECT['DOMAIN-SUFFIX']).toBe('example.com')
    expect(storage.getItem(STORAGE_KEY)).not.toBeNull()
    expect(storage.getItem(LEGACY_STORAGE_KEY)).toBeNull()
  })

  it('keeps the legacy value when the migrated config cannot be written', () => {
    const legacyValue = JSON.stringify({
      policy: 'DIRECT',
      inputs: { 'DOMAIN-SUFFIX': 'example.com' },
    })
    const storage = createStorage(
      { [LEGACY_STORAGE_KEY]: legacyValue },
      STORAGE_KEY,
    )
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {})

    const loaded = loadSavedConfig(storage)

    expect(loaded?.inputsByPolicy.DIRECT['DOMAIN-SUFFIX']).toBe('example.com')
    expect(storage.getItem(STORAGE_KEY)).toBeNull()
    expect(storage.getItem(LEGACY_STORAGE_KEY)).toBe(legacyValue)
    consoleError.mockRestore()
  })
})

function createStorage(
  initialValues: Record<string, string>,
  failingWriteKey?: string,
): Storage {
  const values = new Map(Object.entries(initialValues))

  return {
    get length() {
      return values.size
    },
    clear: () => values.clear(),
    getItem: (key) => values.get(key) ?? null,
    key: (index) => [...values.keys()][index] ?? null,
    removeItem: (key) => values.delete(key),
    setItem: (key, value) => {
      if (key === failingWriteKey) throw new Error('Storage quota exceeded')
      values.set(key, value)
    },
  }
}
