import { useCallback, useState } from 'react'
import { Link } from 'react-router'
import { useAppDispatch, useAppSelector } from '@/app/hooks'
import { ConfirmDialog } from '@/components/ConfirmDialog'
import { Pagination } from '@/components/Pagination'
import { Button } from '@/components/ui/button'
import { useDeleteContactMutation, useListContactsQuery } from '@/features/contacts/api'
import { ContactTable } from '@/features/contacts/ContactTable'
import { setPage, setSearch } from '@/features/contacts/contactsSlice'
import { SearchBox } from '@/features/contacts/SearchBox'
import type { Contact } from '@/features/contacts/types'

export function ContactListPage() {
  const dispatch = useAppDispatch()
  const { search, page, pageSize } = useAppSelector((s) => s.contacts)
  const { data, isLoading, isError, refetch } = useListContactsQuery({
    search,
    page,
    page_size: pageSize,
  })
  const [deleteContact, { isLoading: deleting }] = useDeleteContactMutation()
  const [toDelete, setToDelete] = useState<Contact | null>(null)
  const [deleteError, setDeleteError] = useState(false)

  const handleSearch = useCallback((value: string) => dispatch(setSearch(value.trim())), [dispatch])

  async function confirmDelete() {
    if (!toDelete) return
    setDeleteError(false)
    const result = await deleteContact(toDelete.id)
    if ('error' in result) {
      setDeleteError(true)
    } else if (data && data.items.length === 1 && page > 1) {
      dispatch(setPage(page - 1))
    }
    setToDelete(null)
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-4">
        <h2 className="text-lg font-semibold">Contacts</h2>
        <Button asChild>
          <Link to="/contacts/new">New contact</Link>
        </Button>
      </div>
      <SearchBox value={search} onSearch={handleSearch} />
      {deleteError && (
        <p role="alert" className="text-sm text-destructive">
          Could not delete the contact. Try again.
        </p>
      )}
      {isLoading ? (
        <p className="py-8 text-center text-sm text-muted-foreground">Loading contacts...</p>
      ) : isError || !data ? (
        <div role="alert" className="space-y-2 py-8 text-center text-sm">
          <p className="text-destructive">Could not load contacts.</p>
          <Button variant="outline" onClick={() => refetch()}>
            Retry
          </Button>
        </div>
      ) : (
        <>
          <ContactTable contacts={data.items} onDelete={setToDelete} />
          <Pagination
            page={data.page}
            pageSize={data.page_size}
            total={data.total}
            onPageChange={(p) => dispatch(setPage(p))}
          />
        </>
      )}
      <ConfirmDialog
        open={toDelete !== null}
        title="Delete contact"
        description={`Delete ${toDelete?.first_name ?? 'this contact'}? This cannot be undone.`}
        confirmLabel="Delete"
        busy={deleting}
        onConfirm={confirmDelete}
        onCancel={() => setToDelete(null)}
      />
    </div>
  )
}
