import { useState, type FormEvent } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import type { ContactField, ContactFieldErrors, ContactInput } from './types'
import { trimContact, validateContact } from './validation'

type ContactFormProps = {
  initialValues?: ContactInput
  saving?: boolean
  /** Errors from the server (422), shown beside client errors. */
  serverErrors?: ContactFieldErrors
  submitLabel?: string
  onSubmit: (values: ContactInput) => void
  onCancel: () => void
}

const EMPTY: ContactInput = { first_name: '', phone_number: '' }

export function ContactForm({
  initialValues = EMPTY,
  saving = false,
  serverErrors = {},
  submitLabel = 'Save',
  onSubmit,
  onCancel,
}: ContactFormProps) {
  const [values, setValues] = useState<ContactInput>(initialValues)
  const [touched, setTouched] = useState<Partial<Record<ContactField, boolean>>>({})
  const [submitted, setSubmitted] = useState(false)
  // Server errors go away for a field once the user edits it.
  const [staleServer, setStaleServer] = useState<Partial<Record<ContactField, boolean>>>({})

  const clientErrors = validateContact(values)

  function errorFor(field: ContactField): string | undefined {
    if (submitted || touched[field]) {
      if (clientErrors[field]) return clientErrors[field]
    }
    return staleServer[field] ? undefined : serverErrors[field]
  }

  function change(field: ContactField, value: string) {
    setValues((v) => ({ ...v, [field]: value }))
    setStaleServer((s) => ({ ...s, [field]: true }))
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault()
    setSubmitted(true)
    setStaleServer({})
    if (Object.keys(clientErrors).length > 0) return
    onSubmit(trimContact(values))
  }

  const fields: { name: ContactField; label: string; type: string }[] = [
    { name: 'first_name', label: 'First name', type: 'text' },
    { name: 'phone_number', label: 'Phone number', type: 'tel' },
  ]

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-4">
      {fields.map(({ name, label, type }) => {
        const error = errorFor(name)
        const errorId = `${name}-error`
        return (
          <div key={name} className="space-y-1.5">
            <Label htmlFor={name}>{label}</Label>
            <Input
              id={name}
              name={name}
              type={type}
              value={values[name]}
              onChange={(e) => change(name, e.target.value)}
              onBlur={() => setTouched((t) => ({ ...t, [name]: true }))}
              aria-invalid={error ? true : undefined}
              aria-describedby={error ? errorId : undefined}
            />
            {error && (
              <p id={errorId} className="text-sm text-destructive">
                {error}
              </p>
            )}
          </div>
        )
      })}
      <div className="flex gap-2">
        <Button type="submit" disabled={saving}>
          {saving ? 'Saving...' : submitLabel}
        </Button>
        <Button type="button" variant="outline" onClick={onCancel}>
          Cancel
        </Button>
      </div>
    </form>
  )
}
