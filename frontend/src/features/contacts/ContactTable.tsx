import { Link } from 'react-router'
import { Button } from '@/components/ui/button'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import type { Contact } from './types'

type ContactTableProps = {
  contacts: Contact[]
  onDelete: (contact: Contact) => void
}

export function ContactTable({ contacts, onDelete }: ContactTableProps) {
  if (contacts.length === 0) {
    return <p className="py-8 text-center text-sm text-muted-foreground">No contacts found.</p>
  }
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>First name</TableHead>
          <TableHead>Phone number</TableHead>
          <TableHead className="text-right">Actions</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {contacts.map((contact) => (
          <TableRow key={contact.id}>
            <TableCell>{contact.first_name}</TableCell>
            <TableCell>{contact.phone_number}</TableCell>
            <TableCell className="text-right">
              <div className="flex justify-end gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  asChild
                >
                  <Link to={`/contacts/${contact.id}/edit`} aria-label={`Edit ${contact.first_name}`}>
                    Edit
                  </Link>
                </Button>
                <Button
                  variant="destructive"
                  size="sm"
                  aria-label={`Delete ${contact.first_name}`}
                  onClick={() => onDelete(contact)}
                >
                  Delete
                </Button>
              </div>
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  )
}
