import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { ContactForm } from './ContactForm'

function setup(props: Partial<React.ComponentProps<typeof ContactForm>> = {}) {
  const onSubmit = vi.fn()
  const onCancel = vi.fn()
  render(<ContactForm onSubmit={onSubmit} onCancel={onCancel} {...props} />)
  return { onSubmit, onCancel }
}

async function fill(name: string, phone: string) {
  const n = screen.getByLabelText('First name')
  const p = screen.getByLabelText('Phone number')
  if (name) await userEvent.type(n, name)
  if (phone) await userEvent.type(p, phone)
}

const submit = () => userEvent.click(screen.getByRole('button', { name: 'Save' }))

describe('ContactForm validation', () => {
  it('rejects whitespace-only name', async () => {
    const { onSubmit } = setup()
    await fill('   ', '1234567')
    await submit()
    expect(onSubmit).not.toHaveBeenCalled()
    expect(screen.getByText('First name is required')).toBeInTheDocument()
  })

  it('rejects a name over 100 characters', async () => {
    const { onSubmit } = setup()
    await userEvent.click(screen.getByLabelText('First name'))
    await userEvent.paste('a'.repeat(101))
    await fill('', '1234567')
    await submit()
    expect(onSubmit).not.toHaveBeenCalled()
    expect(screen.getByText('First name must be at most 100 characters')).toBeInTheDocument()
  })

  it('accepts a name of exactly 100 characters', async () => {
    const { onSubmit } = setup()
    await userEvent.click(screen.getByLabelText('First name'))
    await userEvent.paste('a'.repeat(100))
    await fill('', '1234567')
    await submit()
    expect(onSubmit).toHaveBeenCalledWith({ first_name: 'a'.repeat(100), phone_number: '1234567' })
  })

  it.each(['123456', '1'.repeat(16), '12ab567', '123-4567', '12 34567', '++1234567', '1234567+'])(
    'rejects bad phone %s',
    async (phone) => {
      const { onSubmit } = setup()
      await userEvent.click(screen.getByLabelText('Phone number'))
      await userEvent.paste(phone)
      await fill('Ada', '')
      await submit()
      expect(onSubmit).not.toHaveBeenCalled()
      expect(screen.getByText(/7-15 digits/)).toBeInTheDocument()
    },
  )

  it.each(['1234567', '+1234567', '1'.repeat(15), '+' + '1'.repeat(15)])(
    'accepts good phone %s',
    async (phone) => {
      const { onSubmit } = setup()
      await fill('Ada', phone)
      await submit()
      expect(onSubmit).toHaveBeenCalledWith({ first_name: 'Ada', phone_number: phone })
    },
  )

  it('shows no errors before the user interacts', () => {
    setup()
    expect(screen.queryByText('First name is required')).not.toBeInTheDocument()
    expect(screen.getByLabelText('First name')).not.toHaveAttribute('aria-invalid')
  })

  it('clears a client error once the field becomes valid', async () => {
    setup()
    await submit()
    expect(screen.getByText('First name is required')).toBeInTheDocument()
    await userEvent.type(screen.getByLabelText('First name'), 'A')
    expect(screen.queryByText('First name is required')).not.toBeInTheDocument()
    expect(screen.getByLabelText('First name')).not.toHaveAttribute('aria-invalid')
    expect(screen.getByLabelText('First name')).not.toHaveAccessibleDescription('First name is required')
  })

  it('only flags the touched field on blur', async () => {
    setup()
    await userEvent.click(screen.getByLabelText('First name'))
    await userEvent.tab()
    expect(screen.getByText('First name is required')).toBeInTheDocument()
    expect(screen.queryByText('Phone number is required')).not.toBeInTheDocument()
  })
})

describe('ContactForm states and a11y', () => {
  it('uses custom submit label', () => {
    setup({ submitLabel: 'Create contact' })
    expect(screen.getByRole('button', { name: 'Create contact' })).toBeEnabled()
  })

  it('does not submit while saving', async () => {
    const { onSubmit } = setup({
      saving: true,
      initialValues: { first_name: 'Ada', phone_number: '1234567' },
    })
    await userEvent.click(screen.getByRole('button', { name: 'Saving...' }))
    expect(onSubmit).not.toHaveBeenCalled()
  })

  it('cancel stays enabled while saving', () => {
    setup({ saving: true })
    expect(screen.getByRole('button', { name: 'Cancel' })).toBeEnabled()
  })

  it('shows server errors for both fields with aria wiring', () => {
    setup({ serverErrors: { first_name: 'Name taken', phone_number: 'Phone bad' } })
    const name = screen.getByLabelText('First name')
    expect(name).toHaveAttribute('aria-invalid', 'true')
    expect(name).toHaveAccessibleDescription('Name taken')
    expect(screen.getByLabelText('Phone number')).toHaveAccessibleDescription('Phone bad')
  })

  it('editing one field clears only that field server error', async () => {
    setup({ serverErrors: { first_name: 'Name taken', phone_number: 'Phone bad' } })
    await userEvent.type(screen.getByLabelText('First name'), 'x')
    expect(screen.queryByText('Name taken')).not.toBeInTheDocument()
    expect(screen.getByText('Phone bad')).toBeInTheDocument()
  })

  it('has labelled inputs with expected types', () => {
    setup()
    expect(screen.getByLabelText('First name')).toHaveAttribute('type', 'text')
    expect(screen.getByLabelText('Phone number')).toHaveAttribute('type', 'tel')
  })

  it('submits with Enter key', async () => {
    const { onSubmit } = setup()
    await fill('Ada', '1234567')
    await userEvent.keyboard('{Enter}')
    expect(onSubmit).toHaveBeenCalledTimes(1)
  })
})
