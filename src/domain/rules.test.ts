import { describe, expect, it } from 'vite-plus/test'
import { parseYamlToInputs } from './parse-yaml.ts'
import { createEmptyInputsByPolicy, generateYaml, sortLines } from './rules.ts'

describe('sortLines', () => {
  it('trims, removes empty lines, and sorts without case sensitivity', () => {
    expect(sortLines('  zebra\n\nAlpha\nbeta  ')).toBe('Alpha\nbeta\nzebra')
  })
})

describe('generateYaml', () => {
  it('generates the empty configuration shape', () => {
    expect(generateYaml(createEmptyInputsByPolicy())).toBe(`prepend:
  []
append: []
delete: []`)
  })

  it('orders rules by type and then policy group', () => {
    const inputs = createEmptyInputsByPolicy()
    inputs.Proxies['DOMAIN-KEYWORD'] = 'chatgpt'
    inputs.DIRECT['DOMAIN-KEYWORD'] = 'internal'
    inputs.Proxies['PROCESS-NAME'] = 'ChatGPT'

    expect(generateYaml(inputs)).toBe(`prepend:
  - 'DOMAIN-KEYWORD,chatgpt,Proxies'
  - 'DOMAIN-KEYWORD,internal,DIRECT'
  - 'PROCESS-NAME,ChatGPT,Proxies'
append: []
delete: []`)
  })

  it('escapes apostrophes and round-trips their original values', () => {
    const inputs = createEmptyInputsByPolicy()
    inputs.Proxies['PROCESS-NAME-REGEX'] = "Bob's App.*"

    const yaml = generateYaml(inputs)

    expect(yaml).toContain("- 'PROCESS-NAME-REGEX,Bob''s App.*,Proxies'")
    expect(parseYamlToInputs(yaml)).toEqual(inputs)
  })
})

describe('parseYamlToInputs', () => {
  it('separates mixed-policy rules into their matching inputs', () => {
    const parsed = parseYamlToInputs(`prepend:
  - 'DOMAIN-KEYWORD,chatgpt,Proxies'
  - 'DOMAIN-SUFFIX,example.com,DIRECT'
  - 'PROCESS-NAME,ChatGPT,Proxies'
append: []
delete: []`)

    expect(parsed.Proxies['DOMAIN-KEYWORD']).toBe('chatgpt')
    expect(parsed.Proxies['PROCESS-NAME']).toBe('ChatGPT')
    expect(parsed.DIRECT['DOMAIN-SUFFIX']).toBe('example.com')
  })

  it('ignores unsupported rule shapes and policies', () => {
    const parsed = parseYamlToInputs(`prepend:
  - 'DOMAIN-KEYWORD,chatgpt,Proxies'
  - 'MATCH,DIRECT'
  - 'IP-CIDR,10.0.0.0/8,DIRECT'
  - 'DOMAIN-SUFFIX,example.com,Unsupported'
append: []
delete: []`)

    expect(parsed.Proxies['DOMAIN-KEYWORD']).toBe('chatgpt')
    expect(parsed.DIRECT['DOMAIN-SUFFIX']).toBe('')
  })

  it('accepts standard YAML scalar quoting styles', () => {
    const parsed = parseYamlToInputs(`prepend:
  - "DOMAIN-KEYWORD,chatgpt,Proxies"
  - DOMAIN-SUFFIX,example.com,DIRECT
append: []
delete: []`)

    expect(parsed.Proxies['DOMAIN-KEYWORD']).toBe('chatgpt')
    expect(parsed.DIRECT['DOMAIN-SUFFIX']).toBe('example.com')
  })

  it('throws for incomplete and malformed YAML without clearing inputs', () => {
    expect(() =>
      parseYamlToInputs(`prepend:
  - 'DOMAIN-KEYWORD,chatgpt,Proxies`),
    ).toThrow()

    expect(() => parseYamlToInputs('prepend:')).toThrow(
      'Incomplete YAML configuration',
    )

    expect(() =>
      parseYamlToInputs(`prepend:
  - type: DOMAIN-KEYWORD
append: []
delete: []`),
    ).toThrow('Malformed rule line')
  })
})
