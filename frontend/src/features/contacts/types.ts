// Mirrors the backend contact views (see plan/contacts/backend.md).
export type Contact = {
  id: number
  first_name: string
  phone_number: string
  created_at: string
  updated_at: string
}

export type ContactInput = {
  first_name: string
  phone_number: string
}

export type ContactListResponse = {
  items: Contact[]
  total: number
  page: number
  page_size: number
}

export type ContactListParams = {
  search: string
  page: number
  page_size: number
}

export type ContactField = keyof ContactInput
export type ContactFieldErrors = Partial<Record<ContactField, string>>
