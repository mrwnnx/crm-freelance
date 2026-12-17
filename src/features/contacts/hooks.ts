import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'

import { listActivities } from '@/data/activities'
import {
  countContactDependencies,
  createContact,
  createContacts,
  deleteContact,
  getContact,
  listContacts,
  updateContact,
  type ContactInput,
} from '@/data/contacts'
import { listOpportunitiesForContact } from '@/data/opportunities'
import { chunk } from '@/domain/csv'
import { queryKeys } from '@/lib/queryKeys'

export function useContacts() {
  return useQuery({ queryKey: queryKeys.contacts, queryFn: listContacts })
}

export function useContact(id: string) {
  return useQuery({ queryKey: queryKeys.contact(id), queryFn: () => getContact(id) })
}

export function useContactOpportunities(contactId: string) {
  return useQuery({
    queryKey: queryKeys.contactOpportunities(contactId),
    queryFn: () => listOpportunitiesForContact(contactId),
  })
}

export function useContactActivities(contactId: string) {
  return useQuery({
    queryKey: queryKeys.contactActivities(contactId),
    queryFn: () => listActivities({ contactId }),
  })
}

export function useContactDependencies(id: string, enabled: boolean) {
  return useQuery({
    queryKey: queryKeys.contactDependencies(id),
    queryFn: () => countContactDependencies(id),
    enabled,
  })
}

/** Import CSV : lots de 100, renvoie le nombre de contacts créés. */
export function useImportContacts() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (inputs: ContactInput[]) => {
      let total = 0
      for (const batch of chunk(inputs, 100)) total += await createContacts(batch)
      return total
    },
    onSettled: () => void queryClient.invalidateQueries({ queryKey: queryKeys.contacts }),
  })
}

export function useCreateContact() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (input: ContactInput) => createContact(input),
    onSuccess: (contact) => {
      queryClient.setQueryData(queryKeys.contact(contact.id), contact)
      void queryClient.invalidateQueries({ queryKey: queryKeys.contacts, exact: true })
    },
  })
}

export function useUpdateContact(id: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (patch: ContactInput) => updateContact(id, patch),
    onSuccess: (contact) => {
      queryClient.setQueryData(queryKeys.contact(id), contact)
      void queryClient.invalidateQueries({ queryKey: queryKeys.contacts, exact: true })
      void queryClient.invalidateQueries({ queryKey: queryKeys.opportunities })
    },
  })
}

export function useDeleteContact() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => deleteContact(id),
    onSuccess: (_data, id) => {
      queryClient.removeQueries({ queryKey: queryKeys.contact(id) })
      void queryClient.invalidateQueries({ queryKey: queryKeys.contacts, exact: true })
      void queryClient.invalidateQueries({ queryKey: queryKeys.opportunities })
      void queryClient.invalidateQueries({ queryKey: queryKeys.activities })
    },
  })
}
