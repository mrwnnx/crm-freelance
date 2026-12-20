import {
  CURRENCIES,
  currencyDecimals,
  currencySymbol,
  formatMoney,
  fromMinor,
  isCurrency,
  minorToInput,
  parseAmount,
  toMinor,
  weightedAmount,
} from './money.js'

const plain = (s: string) => s.replace(/\s/g, ' ')

describe('money', () => {
  it('converts to minor units', () => {
    expect(toMinor(2400, 'TND')).toBe(2_400_000)
    expect(toMinor(19.99, 'EUR')).toBe(1999)
    expect(toMinor(0.1 + 0.2, 'EUR')).toBe(30)
    expect(fromMinor(2_400_500, 'TND')).toBe(2400.5)
  })

  it('knows currencies', () => {
    expect(CURRENCIES).toContain('TND')
    expect(isCurrency('TND')).toBe(true)
    expect(isCurrency('XXX')).toBe(false)
    expect(isCurrency('toString')).toBe(false)
    expect(currencyDecimals('TND')).toBe(3)
    expect(currencyDecimals('XXX')).toBe(2)
    expect(currencySymbol('EUR')).toBe('€')
    expect(currencySymbol('XXX')).toBe('XXX')
  })

  it('formats like the design', () => {
    expect(plain(formatMoney(2_400_000, 'TND'))).toBe('2 400 DT')
    expect(plain(formatMoney(10_935_000, 'TND'))).toBe('10 935 DT')
    expect(plain(formatMoney(2_400_500, 'TND'))).toBe('2 400,500 DT')
    expect(plain(formatMoney(1250, 'EUR'))).toBe('12,50 €')
    expect(plain(formatMoney(0, 'TND'))).toBe('0 DT')
  })

  it('parses tolerant input', () => {
    expect(parseAmount('2400', 'TND')).toBe(2_400_000)
    expect(parseAmount('2 400', 'TND')).toBe(2_400_000)
    expect(parseAmount('2\u202f400', 'TND')).toBe(2_400_000)
    expect(parseAmount('2400,5', 'TND')).toBe(2_400_500)
    expect(parseAmount('2400.5', 'EUR')).toBe(240_050)
    expect(parseAmount('12,', 'EUR')).toBe(1200)
    expect(parseAmount('0,125', 'EUR')).toBe(13)
    expect(parseAmount('0,124', 'EUR')).toBe(12)
    expect(parseAmount(' 15 ', 'TND')).toBe(15_000)
  })

  it('rejects invalid input', () => {
    expect(parseAmount('', 'TND')).toBeNull()
    expect(parseAmount('abc', 'TND')).toBeNull()
    expect(parseAmount('-5', 'TND')).toBeNull()
    expect(parseAmount('1,2,3', 'TND')).toBeNull()
    expect(parseAmount('99999999999999999999', 'TND')).toBeNull()
  })

  it('prints values back for inputs', () => {
    expect(minorToInput(2_400_000, 'TND')).toBe('2400')
    expect(minorToInput(2_400_500, 'TND')).toBe('2400,5')
    expect(minorToInput(1205, 'EUR')).toBe('12,05')
  })

  it('weights by probability', () => {
    expect(weightedAmount(2_400_000, 50)).toBe(1_200_000)
    expect(weightedAmount(1, 50)).toBe(1)
    expect(weightedAmount(1000, 0)).toBe(0)
  })
})

describe('money in other languages', () => {
  it('formats with the locale digits and separators', () => {
    expect(formatMoney(2_400_000, 'TND', 'en-US')).toBe('2,400\u202fDT')
    expect(formatMoney(2_400_500, 'TND', 'en-US')).toBe('2,400.500\u202fDT')
  })
  it('reads English amounts: comma for thousands, dot for decimals', () => {
    expect(parseAmount('2,400', 'TND', '.')).toBe(2_400_000)
    expect(parseAmount('2,400.5', 'TND', '.')).toBe(2_400_500)
    expect(parseAmount('2400.5', 'EUR', '.')).toBe(240_050)
    // En français, la virgule reste décimale.
    expect(parseAmount('2,4', 'TND')).toBe(2_400)
  })
  it('writes the input value with the language decimal separator', () => {
    expect(minorToInput(2_400_500, 'TND', '.')).toBe('2400.5')
    expect(minorToInput(2_400_500, 'TND')).toBe('2400,5')
  })
})
