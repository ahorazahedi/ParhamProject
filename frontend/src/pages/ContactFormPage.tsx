import { Link, useNavigate, useParams } from 'react-router'
import { Button } from '@/components/ui/button'
import {
  errorStatus,
  fieldErrorsFromError,
  useCreateContactMutation,
  useGetContactQuery,
  useUpdateContactMutation,
} from '@/features/contacts/api'
import { ContactForm } from '@/features/contacts/ContactForm'
import type { ContactInput } from '@/features/contacts/types'

function NotFoundMessage() {
  return (
    <div className="space-y-2">
      <p>Contact not found.</p>
      <Button variant="outline" asChild>
        <Link to="/contacts">Back to contacts</Link>
      </Button>
    </div>
  )
}

/** Create mode at /contacts/new, edit mode at /contacts/:id/edit. */
export function ContactFormPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const isEdit = id !== undefined
  const numericId = Number(id)
  const validId = isEdit && Number.isInteger(numericId) && numericId > 0

  const existing = useGetContactQuery(numericId, { skip: !validId })
  const [createContact, createState] = useCreateContactMutation()
  const [updateContact, updateState] = useUpdateContactMutation()
  const saveState = isEdit ? updateState : createState

  async function handleSubmit(values: ContactInput) {
    const result = isEdit
      ? await updateContact({ id: numericId, body: values })
      : await createContact(values)
    if (!('error' in result)) navigate('/contacts')
  }

  const saveError = saveState.error
  const fieldErrors = fieldErrorsFromError(saveError)
  const generalError =
    saveError && Object.keys(fieldErrors).length === 0 ? 'Could not save the contact.' : null

  let body
  if (isEdit && !validId) {
    body = <NotFoundMessage />
  } else if (isEdit && existing.isLoading) {
    body = <p className="text-sm text-muted-foreground">Loading contact...</p>
  } else if (isEdit && errorStatus(existing.error) === 404) {
    body = <NotFoundMessage />
  } else if (isEdit && (existing.isError || !existing.data)) {
    body = (
      <div role="alert" className="space-y-2">
        <p className="text-destructive">Could not load the contact.</p>
        <Button variant="outline" onClick={() => existing.refetch()}>
          Retry
        </Button>
      </div>
    )
  } else {
    body = (
      <>
        {generalError && (
          <p role="alert" className="mb-4 text-sm text-destructive">
            {generalError}
          </p>
        )}
        <ContactForm
          key={existing.data?.id ?? 'new'}
          initialValues={
            existing.data && {
              first_name: existing.data.first_name,
              phone_number: existing.data.phone_number,
            }
          }
          saving={saveState.isLoading}
          serverErrors={fieldErrors}
          submitLabel={isEdit ? 'Save changes' : 'Create contact'}
          onSubmit={handleSubmit}
          onCancel={() => navigate('/contacts')}
        />
      </>
    )
  }

  return (
    <div className="max-w-md space-y-4">
      <h2 className="text-lg font-semibold">{isEdit ? 'Edit contact' : 'New contact'}</h2>
      {body}
    </div>
  )
}
