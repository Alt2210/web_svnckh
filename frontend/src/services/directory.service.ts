import { database } from '../integrations/supabase/client';
import { callRpc } from './request';
export interface DirectoryEntry {
    club_id: string;
    name: string;
    university: string;
    province: string;
    field: string;
    membership_type: string;
    status: string;
    document_no: string;
    effective_at: string;
}
export interface PublicDecision {
    id: string;
    club_name: string;
    status: string;
    document_no: string;
    effective_at: string;
}
export async function listDirectory(page = 0, search = '', province = '', field = '', type = 'official') { let q = database().from('club_public_directory').select('*', { count: 'exact' }).eq('status', 'active').order('name').range(page * 24, page * 24 + 23); if (type)
    q = q.eq('membership_type', type); if (search.trim())
    q = q.ilike('name', `%${search.replace(/[%_]/g, '')}%`); if (province)
    q = q.eq('province', province); if (field)
    q = q.eq('field', field); const { data, error, count } = await q; if (error)
    throw error; return { rows: data as DirectoryEntry[], total: count || 0 }; }
export async function listPublicDecisions(page = 0) { const { data, error, count } = await database().from('club_public_decisions').select('*', { count: 'exact' }).order('created_at', { ascending: false }).range(page * 24, page * 24 + 23); if (error)
    throw error; return { rows: data as PublicDecision[], total: count || 0 }; }
export const publishMembership = (club: string, type: string, status: string, documentNo: string, effective: string) => callRpc('publish_club_membership', { p_club: club, p_type: type, p_status: status, p_document_no: documentNo, p_effective: effective });
export interface MembershipRequest {
    clubs?:{name:string;university:string}|null;
    id: string;
    club_id: string;
    request_type: string;
    effective_at: string;
    document_path: string;
    note: string;
    status: string;
    created_at: string;
}
export async function membershipRequests(club?: string) { let q = database().from('club_membership_requests').select('*,clubs(name,university)').order('created_at', { ascending: false }).limit(100); if (club)
    q = q.eq('club_id', club); const { data, error } = await q; if (error)
    throw error; return data as MembershipRequest[]; }
export const requestMembershipChange = (club: string, type: string, effective: string, path: string, note: string) => callRpc('request_club_membership_change', { p_club: club, p_type: type, p_effective: effective, p_path: path, p_note: note });
