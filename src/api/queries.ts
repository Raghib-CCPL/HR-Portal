/* Server data through React Query. Pages read with these hooks; changes go through the mutations, which refresh the data after. */
import {QueryClient, queryOptions, useMutation, useSuspenseQuery} from '@tanstack/react-query';
import {api} from './client';
import type {Draft, Opt} from '../data/requests';

export const queryClient = new QueryClient({defaultOptions: {queries: {staleTime: 60_000, structuralSharing: false, retry: 1}}});

export const q = {
  policies: queryOptions({queryKey: ['policies'], queryFn: api.policies}),
  employees: queryOptions({queryKey: ['employees'], queryFn: api.employees}),
  members: queryOptions({queryKey: ['members'], queryFn: api.members}),
  claims: queryOptions({queryKey: ['claims'], queryFn: api.claims}),
  endorsements: queryOptions({queryKey: ['endorsements'], queryFn: api.endorsements}),
  revisions: queryOptions({queryKey: ['revisions'], queryFn: api.revisions}),
  notifications: queryOptions({queryKey: ['notifications'], queryFn: api.notifications}),
};

export const usePolicies = () => useSuspenseQuery(q.policies).data;
export const useEmployees = () => useSuspenseQuery(q.employees).data;
export const useMembers = () => useSuspenseQuery(q.members).data;
export const useClaims = () => useSuspenseQuery(q.claims).data;
export const useEndorsements = () => useSuspenseQuery(q.endorsements).data;
export const useRevisions = () => useSuspenseQuery(q.revisions).data;
export const useNotifications = () => useSuspenseQuery(q.notifications).data;

/* every change can touch requests, claims and notifications together, so all of it is refreshed */
const refresh = () => queryClient.invalidateQueries();
export const useSendEndorsement = () => useMutation({mutationFn: (d: Draft) => api.sendEndorsement(d), onSuccess: refresh});
export const useReplyEndorsement = () => useMutation({mutationFn: ({id, reply}: {id: string, reply: string}) => api.replyEndorsement(id, reply), onSuccess: refresh});
export const useWithdrawEndorsement = () => useMutation({mutationFn: (id: string) => api.withdrawEndorsement(id), onSuccess: refresh});
export const useInsurerStep = () => useMutation({mutationFn: (id: string) => api.insurerStep(id), onSuccess: refresh});
export const useSendRevision = () => useMutation({mutationFn: (v: {emp: string, items: {no: string, amt: number}[], opts: Opt[], note: string}) => api.sendRevision(v.emp, v.items, v.opts, v.note), onSuccess: refresh});
export const useInsurerDecide = () => useMutation({mutationFn: (v: {id: string, no: string, kind: 'docs' | 'reject' | 'approve'}) => api.insurerDecide(v.id, v.no, v.kind), onSuccess: refresh});
export const useReadNotifications = () => useMutation({mutationFn: (which: number | 'all') => api.readNotifications(which), onSuccess: refresh});

/* everything the pages read, fetched before the first page shows */
export const prefetchAll = () => Promise.all(Object.values(q).map(o => queryClient.ensureQueryData(o as Parameters<typeof queryClient.ensureQueryData>[0])));
