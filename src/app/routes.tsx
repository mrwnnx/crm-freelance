import type { RouteObject } from 'react-router'

import { CheckEmailPage } from '@/features/auth/CheckEmailPage'
import { ForgotPasswordPage } from '@/features/auth/ForgotPasswordPage'
import { LoginPage } from '@/features/auth/LoginPage'
import { ResetPasswordPage } from '@/features/auth/ResetPasswordPage'
import { SignupPage } from '@/features/auth/SignupPage'
import { ContactDetailPage } from '@/features/contacts/ContactDetailPage'
import { ContactsPage } from '@/features/contacts/ContactsPage'
import { NotFoundPage } from '@/features/NotFoundPage'
import { OpportunityDetailPage } from '@/features/opportunities/OpportunityDetailPage'
import { PipelinePage } from '@/features/pipeline/PipelinePage'
import { SettingsPage } from '@/features/settings/SettingsPage'
import { TodayPage } from '@/features/today/TodayPage'

import { AppLayout } from './AppLayout'
import { AuthLayout } from './AuthLayout'

/** Routes de docs/SPEC_MVP.md §3. La garde d'authentification arrive en phase 2. */
export const routes: RouteObject[] = [
  {
    element: <AuthLayout />,
    children: [
      { path: '/connexion', element: <LoginPage /> },
      { path: '/inscription', element: <SignupPage /> },
      { path: '/verifie-ton-email', element: <CheckEmailPage /> },
      { path: '/mot-de-passe-oublie', element: <ForgotPasswordPage /> },
      { path: '/nouveau-mot-de-passe', element: <ResetPasswordPage /> },
    ],
  },
  {
    element: <AppLayout />,
    children: [
      { path: '/', element: <TodayPage /> },
      { path: '/pipeline', element: <PipelinePage /> },
      { path: '/contacts', element: <ContactsPage /> },
      { path: '/contacts/:id', element: <ContactDetailPage /> },
      { path: '/opportunites/:id', element: <OpportunityDetailPage /> },
      { path: '/reglages', element: <SettingsPage /> },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
]
