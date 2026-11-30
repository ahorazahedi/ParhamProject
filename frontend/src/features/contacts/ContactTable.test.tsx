import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'
import { describe, expect, it, vi } from 'vitest'
import { ContactTable } from './ContactTable'
import type { Contact } from './types'

const contacts: Contact[] = [
  { id: 2, first_name: 'Bob', phone_number: '+9876543', created_at: '', updated_at: '' },
  { id: 1, first_name: 'Ada', phone_number: '1234567', created_at: '', updated_at: '' },
]

function setup(items: Contact[], onDelete = vi.fn()) {
  render(
    <MemoryRouter>
      <ContactTable contacts={items} onDelete={onDelete} />
    </MemoryRouter>,
  )
  return onDelete
}

describe('ContactTable', () => {
  it('renders rows', () => {
    setup(contacts)
    expect(screen.getByText('Ada')).toBeInTheDocument()
    expect(screen.getByText('+9876543')).toBeInTheDocument()
    expect(screen.getAllByRole('row')).toHaveLength(3)
  })

  it('links Edit to the edit route', () => {
    setup(contacts)
    expect(screen.getByRole('link', { name: 'Edit Ada' })).toHaveAttribute(
      'href',
      '/contacts/1/edit',
    )
  })

  it('shows empty state', () => {
    setup([])
    expect(screen.getByText('No contacts found.')).toBeInTheDocument()
    expect(screen.queryByRole('table')).not.toBeInTheDocument()
  })

  it('calls onDelete with the contact', async () => {
    const onDelete = setup(contacts)
    await userEvent.click(screen.getByRole('button', { name: 'Delete Ada' }))
    expect(onDelete).toHaveBeenCalledWith(contacts[1])
  })
})
