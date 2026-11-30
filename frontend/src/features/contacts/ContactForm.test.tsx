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

describe('ContactForm', () => {
  it('blocks invalid submit and shows errors', async () => {
    const { onSubmit } = setup()
    await userEvent.click(screen.getByRole('button', { name: 'Save' }))
    expect(onSubmit).not.toHaveBeenCalled()
    expect(screen.getByText('First name is required')).toBeInTheDocument()
    expect(screen.getByText('Phone number is required')).toBeInTheDocument()
    const name = screen.getByLabelText('First name')
    expect(name).toHaveAttribute('aria-invalid', 'true')
    expect(name).toHaveAccessibleDescription('First name is required')
  })

  it('validates on blur', async () => {
    setup()
    await userEvent.type(screen.getByLabelText('Phone number'), 'abc')
    await userEvent.tab()
    expect(screen.getByText(/7-15 digits/)).toBeInTheDocument()
  })

  it('submits trimmed values', async () => {
    const { onSubmit } = setup()
    await userEvent.type(screen.getByLabelText('First name'), '  Ada  ')
    await userEvent.type(screen.getByLabelText('Phone number'), ' +1234567 ')
    await userEvent.click(screen.getByRole('button', { name: 'Save' }))
    expect(onSubmit).toHaveBeenCalledWith({ first_name: 'Ada', phone_number: '+1234567' })
  })

  it('prefills initial values (edit mode)', () => {
    setup({ initialValues: { first_name: 'Ada', phone_number: '1234567' } })
    expect(screen.getByLabelText('First name')).toHaveValue('Ada')
    expect(screen.getByLabelText('Phone number')).toHaveValue('1234567')
  })

  it('disables submit while saving', () => {
    setup({ saving: true })
    expect(screen.getByRole('button', { name: 'Saving...' })).toBeDisabled()
  })

  it('shows server errors until the field is edited', async () => {
    setup({
      initialValues: { first_name: 'Ada', phone_number: '1234567' },
      serverErrors: { phone_number: 'Server says no' },
    })
    expect(screen.getByText('Server says no')).toBeInTheDocument()
    await userEvent.type(screen.getByLabelText('Phone number'), '8')
    expect(screen.queryByText('Server says no')).not.toBeInTheDocument()
  })

  it('cancel calls onCancel', async () => {
    const { onCancel } = setup()
    await userEvent.click(screen.getByRole('button', { name: 'Cancel' }))
    expect(onCancel).toHaveBeenCalled()
  })
})
