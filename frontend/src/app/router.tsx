import { createBrowserRouter, Navigate, type RouteObject } from 'react-router'
import { App } from '@/app/App'
import { ContactFormPage } from '@/pages/ContactFormPage'
import { ContactListPage } from '@/pages/ContactListPage'
import { NotFoundPage } from '@/pages/NotFoundPage'

export const routes: RouteObject[] = [
  {
    path: '/',
    element: <App />,
    children: [
      { index: true, element: <Navigate to="/contacts" replace /> },
      { path: 'contacts', element: <ContactListPage /> },
      { path: 'contacts/new', element: <ContactFormPage /> },
      { path: 'contacts/:id/edit', element: <ContactFormPage /> },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
]

export const router = createBrowserRouter(routes)
