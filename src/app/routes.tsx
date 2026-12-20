import type { RouteObject } from 'react-router'

import { CheckEmailPage } from '@/features/auth/CheckEmailPage'
import { ForgotPasswordPage } from '@/features/auth/ForgotPasswordPage'
import { LoginPage } from '@/features/auth/LoginPage'
import { ResetPasswordPage } from '@/features/auth/ResetPasswordPage'
import { SignupPage } from '@/features/auth/SignupPage'
import { SpaceCallbackPage } from '@/features/auth/SpaceCallbackPage'
import { ClaudeConsentPage } from '@/features/claude/ClaudeConsentPage'
import { ContactDetailPage } from '@/features/contacts/ContactDetailPage'
import { ContactsPage } from '@/features/contacts/ContactsPage'
import { DashboardPage } from '@/features/dashboard/DashboardPage'
import { LegalPage } from '@/features/legal/LegalPage'
import { NotFoundPage } from '@/features/NotFoundPage'
import { OpportunityDetailPage } from '@/features/opportunities/OpportunityDetailPage'
import { PipelinePage } from '@/features/pipeline/PipelinePage'
import { SettingsPage } from '@/features/settings/SettingsPage'
import { TodayPage } from '@/features/today/TodayPage'
import { texts } from '@/i18n'

import { AppLayout } from './AppLayout'
import { EmailAccountOnly, PublicOnly, RequireAuth } from './AuthGuard'
import { AuthLayout } from './AuthLayout'

/** Routes de docs/SPEC_MVP.md §3. */
export const routes: RouteObject[] = [
  {
    element: <AuthLayout />,
    children: [
      {
        element: <PublicOnly />,
        children: [
          { path: '/connexion', element: <LoginPage /> },
          {
            element: <EmailAccountOnly />,
            children: [
              { path: '/inscription', element: <SignupPage /> },
              { path: '/verifie-ton-email', element: <CheckEmailPage /> },
              { path: '/mot-de-passe-oublie', element: <ForgotPasswordPage /> },
            ],
          },
        ],
      },
      {
        element: <EmailAccountOnly />,
        children: [
          // Accessible avec la session de récupération créée par le lien reçu par email.
          { path: '/nouveau-mot-de-passe', element: <ResetPasswordPage /> },
        ],
      },
      // Retour du site Space Academy (« Se connecter avec mon compte Space »).
      { path: '/connexion/space', element: <SpaceCallbackPage /> },
    ],
  },
  // Pages légales : publiques, avec ou sans session.
  { path: '/conditions-utilisation', element: <LegalPage document={texts.legal.terms} /> },
  { path: '/confidentialite', element: <LegalPage document={texts.legal.privacy} /> },
  { path: '/mentions-legales', element: <LegalPage document={texts.legal.notice} /> },
  {
    element: <RequireAuth />,
    children: [
      // Page d'accord de Claude (serveur OAuth de Supabase, docs/MCP.md).
      {
        element: <AuthLayout />,
        children: [{ path: '/autoriser-claude', element: <ClaudeConsentPage /> }],
      },
      {
        element: <AppLayout />,
        children: [
          { path: '/', element: <TodayPage /> },
          { path: '/pipeline', element: <PipelinePage /> },
          { path: '/contacts', element: <ContactsPage /> },
          { path: '/contacts/:id', element: <ContactDetailPage /> },
          { path: '/opportunites/:id', element: <OpportunityDetailPage /> },
          { path: '/tableau-de-bord', element: <DashboardPage /> },
          { path: '/reglages', element: <SettingsPage /> },
          { path: '*', element: <NotFoundPage /> },
        ],
      },
    ],
  },
]
