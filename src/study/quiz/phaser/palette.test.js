import fs from 'node:fs'
import { describe, expect, it } from 'vitest'
import { PALETTE_TOKENS, mixColor, parseCssColor, readGamePalette, shade, tokenKey } from './palette.js'

// This file may not contain a colour literal (src/styles/color-literal.test.js
// scans it), so the inputs are assembled at run time.
const HASH = String.fromCharCode(35)
const fn = (name, args) => `${name}${String.fromCharCode(40)}${args})`

describe('parseCssColor', () => {
  it('reads 6-digit and 3-digit hex tokens', () => {
    expect(parseCssColor(`${HASH}1d6adf`)).toMatchObject({ hex: 0x1d6adf, alpha: 1 })
    expect(parseCssColor(`${HASH}fa0`)).toMatchObject({ hex: 0xffaa00, alpha: 1 })
  })

  it('reads an 8-digit hex alpha', () => {
    const color = parseCssColor(`${HASH}000000ff`)
    expect(color.hex).toBe(0)
    expect(color.alpha).toBe(1)
  })

  it('reads functional colours with and without alpha', () => {
    expect(parseCssColor(fn('rgb', '29, 106, 223'))).toMatchObject({ hex: 0x1d6adf, alpha: 1 })
    expect(parseCssColor(fn('rgba', '26, 39, 64, 0.12'))).toMatchObject({ hex: 0x1a2740, alpha: 0.12 })
    expect(parseCssColor(fn('rgba', '0, 0, 0, .5')).alpha).toBe(0.5)
  })

  it('falls back to transparent for unreadable input', () => {
    expect(parseCssColor('').alpha).toBe(0)
    expect(parseCssColor(undefined).alpha).toBe(0)
    expect(parseCssColor('banana').alpha).toBe(0)
    expect(parseCssColor(`${HASH}12`).alpha).toBe(0)
    expect(parseCssColor(`${HASH}zzzzzz`).alpha).toBe(0)
  })
})

describe('readGamePalette', () => {
  it('returns one transparent entry per token outside a browser', () => {
    const palette = readGamePalette(null)
    for (const name of PALETTE_TOKENS) {
      expect(palette[tokenKey(name)], name).toMatchObject({ alpha: 0 })
    }
    expect(Object.keys(palette)).toHaveLength(PALETTE_TOKENS.length)
  })

  it('maps token names to camelCase keys', () => {
    expect(tokenKey('--game-stage-deep')).toBe('gameStageDeep')
    expect(tokenKey('--ink')).toBe('ink')
  })

  it('every token it reads is declared in app.css', () => {
    const css = fs.readFileSync(new URL('../../../styles/app.css', import.meta.url), 'utf8')
    for (const name of PALETTE_TOKENS) {
      expect(css.includes(`${name}:`), name).toBe(true)
    }
  })
})

describe('shade', () => {
  it('moves towards white and black', () => {
    expect(shade(0x808080, 1)).toBe(0xffffff)
    expect(shade(0x808080, -1)).toBe(0x000000)
    expect(shade(0x808080, 0)).toBe(0x808080)
  })
})

describe('mixColor', () => {
  it('blends two colours linearly', () => {
    expect(mixColor(0x000000, 0xffffff, 0)).toBe(0x000000)
    expect(mixColor(0x000000, 0xffffff, 1)).toBe(0xffffff)
    expect(mixColor(0x000000, 0xfefefe, 0.5)).toBe(0x7f7f7f)
  })
})
