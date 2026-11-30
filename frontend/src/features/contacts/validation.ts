import type { ContactFieldErrors, ContactInput } from './types'

export const FIRST_NAME_MAX = 100
const PHONE_PATTERN = /^\+?\d{7,15}$/

/** Same rules as the backend views. Returns an empty object when valid. */
export function validateContact(input: ContactInput): ContactFieldErrors {
  const errors: ContactFieldErrors = {}
  const name = input.first_name.trim()
  const phone = input.phone_number.trim()

  if (!name) {
    errors.first_name = 'First name is required'
  } else if (name.length > FIRST_NAME_MAX) {
    errors.first_name = `First name must be at most ${FIRST_NAME_MAX} characters`
  }

  if (!phone) {
    errors.phone_number = 'Phone number is required'
  } else if (!PHONE_PATTERN.test(phone)) {
    errors.phone_number = 'Use 7-15 digits, optionally starting with +'
  }

  return errors
}

export function trimContact(input: ContactInput): ContactInput {
  return { first_name: input.first_name.trim(), phone_number: input.phone_number.trim() }
}
