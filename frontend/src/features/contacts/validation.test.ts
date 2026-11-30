import { describe, expect, it } from 'vitest'
import { trimContact, validateContact } from './validation'

const ok = { first_name: 'Ada', phone_number: '+12345678' }

describe('validateContact', () => {
  it('accepts valid input', () => {
    expect(validateContact(ok)).toEqual({})
  })

  it('accepts digits-only phone at both length limits', () => {
    expect(validateContact({ ...ok, phone_number: '1234567' })).toEqual({})
    expect(validateContact({ ...ok, phone_number: '123456789012345' })).toEqual({})
  })

  it('rejects empty or blank name', () => {
    expect(validateContact({ ...ok, first_name: '' }).first_name).toBeDefined()
    expect(validateContact({ ...ok, first_name: '   ' }).first_name).toBeDefined()
  })

  it('rejects name over 100 chars, accepts exactly 100', () => {
    expect(validateContact({ ...ok, first_name: 'a'.repeat(101) }).first_name).toBeDefined()
    expect(validateContact({ ...ok, first_name: 'a'.repeat(100) })).toEqual({})
  })

  it.each(['', '123456', '1234567890123456', '12-345-678', 'abcdefgh', '++1234567', '123+4567'])(
    'rejects bad phone %j',
    (phone) => {
      expect(validateContact({ ...ok, phone_number: phone }).phone_number).toBeDefined()
    },
  )

  it('trims before validating', () => {
    expect(validateContact({ first_name: '  Ada ', phone_number: ' 1234567 ' })).toEqual({})
  })
})

describe('trimContact', () => {
  it('trims both fields', () => {
    expect(trimContact({ first_name: ' Ada ', phone_number: ' 1234567 ' })).toEqual({
      first_name: 'Ada',
      phone_number: '1234567',
    })
  })
})
