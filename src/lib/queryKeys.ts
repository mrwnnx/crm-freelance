/** Clés TanStack Query centralisées. */
export const queryKeys = {
  profile: ['profile'] as const,
  claudeGrants: ['claude-grants'] as const,
  stages: ['stages'] as const,
  contacts: ['contacts'] as const,
  contact: (id: string) => ['contacts', id] as const,
  contactDependencies: (id: string) => ['contacts', id, 'dependencies'] as const,
  opportunities: ['opportunities'] as const,
  opportunity: (id: string) => ['opportunities', id] as const,
  contactOpportunities: (contactId: string) => ['opportunities', 'contact', contactId] as const,
  activities: ['activities'] as const,
  templates: ['templates'] as const,
  contactActivities: (contactId: string) => ['activities', 'contact', contactId] as const,
  opportunityActivities: (opportunityId: string) =>
    ['activities', 'opportunity', opportunityId] as const,
}
