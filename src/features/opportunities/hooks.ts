import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'

import { createActivity, listActivities, type ActivityInput } from '@/data/activities'
import { createContact, type ContactInput } from '@/data/contacts'
import {
  createOpportunity,
  deleteOpportunity,
  getOpportunity,
  listOpportunities,
  moveOpportunityToStage,
  updateOpportunity,
  type OpportunityInput,
  type OpportunityPatch,
  type OpportunityWithContact,
} from '@/data/opportunities'
import { applyStageMove } from '@/domain/probability'
import { queryKeys } from '@/lib/queryKeys'
import type { LostReason, Opportunity, Stage } from '@/types/database'

export function useOpportunities() {
  return useQuery({ queryKey: queryKeys.opportunities, queryFn: listOpportunities })
}

export function useOpportunity(id: string) {
  return useQuery({ queryKey: queryKeys.opportunity(id), queryFn: () => getOpportunity(id) })
}

export function useOpportunityActivities(id: string) {
  return useQuery({
    queryKey: queryKeys.opportunityActivities(id),
    queryFn: () => listActivities({ opportunityId: id }),
  })
}

export type CreateOpportunityInput = Omit<OpportunityInput, 'contact_id'> & {
  /** Contact existant, ou nom d'un contact à créer à la volée. */
  contact: { id: string } | { newName: string }
  /** Note de l'activité « Opportunité créée » (ex. « Étape Prospect · 10 % »). */
  createdNote: string
}

/** Crée (si besoin) le contact, puis l'opportunité et l'activité « Opportunité créée ». */
export function useCreateOpportunity() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async ({ contact, createdNote, ...input }: CreateOpportunityInput) => {
      let contactId: string
      if ('id' in contact) {
        contactId = contact.id
      } else {
        const created = await createContact({
          name: contact.newName,
          source: 'autre',
        } satisfies ContactInput)
        contactId = created.id
      }
      const opportunity = await createOpportunity({ ...input, contact_id: contactId })
      await createActivity({
        contact_id: contactId,
        opportunity_id: opportunity.id,
        type: 'created',
        note: createdNote,
        auto: true,
      })
      return opportunity
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.opportunities })
      void queryClient.invalidateQueries({ queryKey: queryKeys.contacts })
      void queryClient.invalidateQueries({ queryKey: queryKeys.activities })
    },
  })
}

function patchCaches(
  queryClient: ReturnType<typeof useQueryClient>,
  id: string,
  update: (o: OpportunityWithContact) => OpportunityWithContact,
) {
  queryClient.setQueryData<OpportunityWithContact[]>(queryKeys.opportunities, (list) =>
    list?.map((o) => (o.id === id ? update(o) : o)),
  )
  queryClient.setQueryData<OpportunityWithContact | null>(queryKeys.opportunity(id), (o) =>
    o ? update(o) : o,
  )
}

/** Mise à jour d'un ou plusieurs champs (jamais l'étape). */
export function useUpdateOpportunity(id: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (patch: OpportunityPatch) => updateOpportunity(id, patch),
    onSuccess: (saved: Opportunity) => {
      patchCaches(queryClient, id, (o) => ({ ...o, ...saved }))
      void queryClient.invalidateQueries({ queryKey: queryKeys.opportunities })
    },
  })
}

export function useDeleteOpportunity() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => deleteOpportunity(id),
    onSuccess: (_data, id) => {
      queryClient.removeQueries({ queryKey: queryKeys.opportunity(id) })
      void queryClient.invalidateQueries({ queryKey: queryKeys.opportunities })
      void queryClient.invalidateQueries({ queryKey: queryKeys.contacts })
      void queryClient.invalidateQueries({ queryKey: queryKeys.activities })
    },
  })
}

type MoveVars = {
  opportunity: Opportunity
  from: Stage
  to: Stage
  /** Passage en Perdu : raison et éventuelle relance à 6 mois. */
  lost?: { reason: LostReason | null; remindDate: string | null; remindNote: string | null }
}

/**
 * Change d'étape : mise à jour optimiste (mêmes règles que la fonction SQL),
 * puis appel à move_opportunity_to_stage. En cas d'erreur, retour à l'état initial.
 */
export function useMoveOpportunity() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async ({ opportunity, to, lost }: MoveVars) => {
      const moved = await moveOpportunityToStage(opportunity.id, to.id)
      if (to.kind !== 'lost' || !lost) return moved
      return updateOpportunity(opportunity.id, {
        lost_reason: lost.reason,
        next_action_date: lost.remindDate,
        next_action_note: lost.remindNote,
      })
    },
    onMutate: async ({ opportunity, from, to, lost }) => {
      await queryClient.cancelQueries({ queryKey: queryKeys.opportunities })
      const previousList = queryClient.getQueryData<OpportunityWithContact[]>(
        queryKeys.opportunities,
      )
      const previousOne = queryClient.getQueryData<OpportunityWithContact | null>(
        queryKeys.opportunity(opportunity.id),
      )
      const now = new Date().toISOString()
      patchCaches(queryClient, opportunity.id, (o) => ({
        ...applyStageMove(o, from, to),
        stage_id: to.id,
        won_at: to.kind === 'won' ? now : null,
        lost_at: to.kind === 'lost' ? now : null,
        ...(to.kind === 'lost' && lost
          ? {
              lost_reason: lost.reason,
              next_action_date: lost.remindDate,
              next_action_note: lost.remindNote,
            }
          : {}),
      }))
      return { previousList, previousOne }
    },
    onError: (_err, { opportunity }, context) => {
      if (!context) return
      queryClient.setQueryData(queryKeys.opportunities, context.previousList)
      queryClient.setQueryData(queryKeys.opportunity(opportunity.id), context.previousOne)
    },
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.opportunities })
      void queryClient.invalidateQueries({ queryKey: queryKeys.contacts })
      void queryClient.invalidateQueries({ queryKey: queryKeys.activities })
    },
  })
}

export type CompleteFollowUpInput = {
  opportunity: Opportunity
  activity: Pick<ActivityInput, 'type' | 'outcome' | 'note'>
  next: { date: string | null; note: string | null }
  /** Changement d'étape optionnel. */
  move?: { from: Stage; to: Stage }
}

/**
 * « Relance faite » : enregistre l'échange, la prochaine relance et, si
 * demandé, le changement d'étape — un seul bouton « Enregistrer ».
 */
export function useCompleteFollowUp() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async ({ opportunity, activity, next, move }: CompleteFollowUpInput) => {
      await createActivity({
        ...activity,
        contact_id: opportunity.contact_id,
        opportunity_id: opportunity.id,
      })
      await updateOpportunity(opportunity.id, {
        next_action_date: next.date,
        next_action_note: next.note,
      })
      if (move && move.to.id !== move.from.id) {
        await moveOpportunityToStage(opportunity.id, move.to.id)
      }
    },
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.opportunities })
      void queryClient.invalidateQueries({ queryKey: queryKeys.contacts })
      void queryClient.invalidateQueries({ queryKey: queryKeys.activities })
    },
  })
}

/** « Reporter » : change seulement la date (aucune activité). Mise à jour optimiste. */
export function usePostponeFollowUp() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, date }: { id: string; date: string }) =>
      updateOpportunity(id, { next_action_date: date }),
    onMutate: async ({ id, date }) => {
      await queryClient.cancelQueries({ queryKey: queryKeys.opportunities })
      const previousList = queryClient.getQueryData<OpportunityWithContact[]>(
        queryKeys.opportunities,
      )
      const previousOne = queryClient.getQueryData<OpportunityWithContact | null>(
        queryKeys.opportunity(id),
      )
      patchCaches(queryClient, id, (o) => ({ ...o, next_action_date: date }))
      return { previousList, previousOne }
    },
    onError: (_err, { id }, context) => {
      if (!context) return
      queryClient.setQueryData(queryKeys.opportunities, context.previousList)
      queryClient.setQueryData(queryKeys.opportunity(id), context.previousOne)
    },
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.opportunities })
    },
  })
}

/** Fixe (ou retire) la prochaine relance et sa note. */
export function useSetNextFollowUp() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, date, note }: { id: string; date: string | null; note: string | null }) =>
      updateOpportunity(id, { next_action_date: date, next_action_note: note }),
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.opportunities })
      void queryClient.invalidateQueries({ queryKey: queryKeys.contacts })
    },
  })
}
