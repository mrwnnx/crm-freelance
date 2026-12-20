import { cleanPhone, telUrl, toWhatsappDigits, whatsappUrl, willAddCountryCode } from './phone.js'

describe('phone', () => {
  it('cleans separators', () => {
    expect(cleanPhone(' +216 (20) 123-456. ')).toBe('+21620123456')
  })

  it('normalizes Tunisian numbers', () => {
    expect(toWhatsappDigits('+216 20 123 456', '216')).toBe('21620123456')
    expect(toWhatsappDigits('0021620123456', '216')).toBe('21620123456')
    expect(toWhatsappDigits('20 123 456', '216')).toBe('21620123456')
    expect(toWhatsappDigits('20.123.456', '216')).toBe('21620123456')
  })

  it('handles a local leading 0', () => {
    expect(toWhatsappDigits('06 12 34 56 78', '33')).toBe('33612345678')
  })

  it('keeps full international numbers without +', () => {
    expect(toWhatsappDigits('21620123456', '216')).toBe('21620123456')
  })

  it('rejects unusable numbers', () => {
    expect(toWhatsappDigits('', '216')).toBeNull()
    expect(toWhatsappDigits('1234', '216')).toBeNull()
    expect(toWhatsappDigits('+1234567890123456', '216')).toBeNull()
    expect(toWhatsappDigits('abc', '216')).toBeNull()
  })

  it('tells when the country code is added', () => {
    expect(willAddCountryCode('20 445 118')).toBe(true)
    expect(willAddCountryCode('+216 20 445 118')).toBe(false)
    expect(willAddCountryCode('204451')).toBe(false)
  })

  it('builds links', () => {
    expect(whatsappUrl('20 123 456', '216')).toBe('https://wa.me/21620123456')
    expect(whatsappUrl('12', '216')).toBeNull()
    expect(telUrl('20 123 456', '216')).toBe('tel:+21620123456')
    expect(telUrl('12', '216')).toBeNull()
  })
})
