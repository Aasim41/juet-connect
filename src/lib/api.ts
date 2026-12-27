import { isSupabaseConfigured, supabase } from './supabase';
import type { EventKind, PostAudience } from './types';

function requireClient() {
  if (!isSupabaseConfigured || !supabase) {
    throw new Error('Supabase is not configured. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY.');
  }
  return supabase;
}

export const backendApi = {
  isReady: isSupabaseConfigured,

  // Auth
  async signInWithGoogle(redirectTo?: string) {
    const client = requireClient();
    return client.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: redirectTo ?? window.location.origin },
    });
  },

  async signOut() {
    const client = requireClient();
    return client.auth.signOut();
  },

  async deleteAccount() {
    const client = requireClient();
    return client.functions.invoke('delete-account', { method: 'POST' });
  },

  // Public reads
  async fetchClubs() {
    const client = requireClient();
    return client.from('clubs').select('*').eq('is_active', true).order('name');
  },

  async fetchFestsAndEditions() {
    const client = requireClient();
    const [fests, editions] = await Promise.all([
      client.from('fests').select('*').order('name'),
      client.from('fest_editions').select('*').order('starts_on', { ascending: false }),
    ]);
    return { fests, editions };
  },

  async fetchPublishedEvents() {
    const client = requireClient();
    return client.from('events').select('*').neq('status', 'draft').order('starts_at');
  },

  async fetchPostsForClub(clubId: string) {
    const client = requireClient();
    return client
      .from('posts')
      .select('*')
      .eq('club_id', clubId)
      .is('deleted_at', null)
      .order('created_at', { ascending: false });
  },

  async fetchReplies(postId: string) {
    const client = requireClient();
    return client
      .from('post_replies')
      .select('*')
      .eq('post_id', postId)
      .order('created_at', { ascending: true });
  },

  async fetchPostReads(postId: string) {
    const client = requireClient();
    return client
      .from('post_reads')
      .select('post_id, user_id, read_at')
      .eq('post_id', postId)
      .order('read_at', { ascending: false });
  },

  // Club & membership RPCs
  async joinClub(clubId: string) {
    return requireClient().rpc('join_club', { target_club: clubId });
  },

  async leaveClub(clubId: string) {
    return requireClient().rpc('leave_club', { target_club: clubId });
  },

  async decideMember(clubId: string, userId: string, approve: boolean) {
    return requireClient().rpc('decide_member', {
      target_club: clubId,
      target_user: userId,
      approve,
    });
  },

  async setCoordinator(clubId: string, userId: string, enable: boolean) {
    return requireClient().rpc('set_coordinator', {
      target_club: clubId,
      target_user: userId,
      make_coordinator: enable,
    });
  },

  // Events, registrations & manual UPI payments
  async registerForEvent(params: {
    eventId: string;
    answers: Record<string, string | boolean>;
    teamName?: string;
    joinCode?: string;
  }) {
    return requireClient().rpc('register', {
      target_event: params.eventId,
      submitted_answers: params.answers,
      team_name: params.teamName ?? null,
      join_code_input: params.joinCode ?? null,
    });
  },

  async cancelRegistration(registrationId: string) {
    return requireClient().rpc('cancel_registration', { target_registration: registrationId });
  },

  async submitUtr(registrationId: string, utr: string) {
    return requireClient().rpc('submit_utr', {
      target_registration: registrationId,
      raw_utr: utr,
    });
  },

  async reviewPayment(registrationId: string, approve: boolean, reason: string) {
    return requireClient().rpc('review_payment', {
      target_registration: registrationId,
      approve,
      reason,
    });
  },

  // Notices, replies & read confirmations (club-scoped only)
  async createClubNotice(params: {
    clubId: string;
    title: string;
    body: string;
    audience: PostAudience;
    imagePath?: string | null;
  }) {
    return requireClient().from('posts').insert({
      club_id: params.clubId,
      edition_id: null,
      title: params.title,
      body: params.body,
      audience: params.audience,
      image_path: params.imagePath ?? null,
    });
  },

  async markPostRead(postId: string, userId: string) {
    return requireClient().from('post_reads').upsert(
      { post_id: postId, user_id: userId, read_at: new Date().toISOString() },
      { onConflict: 'post_id,user_id' },
    );
  },

  async createReply(postId: string, authorId: string, body: string) {
    return requireClient().from('post_replies').insert({
      post_id: postId,
      author_id: authorId,
      body: body.slice(0, 800),
    });
  },

  async registerDeviceToken(token: string) {
    return requireClient().rpc('register_device', { device_token: token });
  },

  // Storage upload (respects 1 MB WebP limit & public/private buckets)
  async uploadImage(params: {
    bucket: 'media' | 'private-media';
    path: string;
    blob: Blob;
  }) {
    return requireClient().storage.from(params.bucket).upload(params.path, params.blob, {
      contentType: params.blob.type || 'image/webp',
      cacheControl: params.bucket === 'media' ? '31536000' : '3600',
      upsert: false,
    });
  },

  // Utility type export check for callers creating public activities
  buildEventPayload(params: {
    clubId: string | null;
    editionId: string | null;
    kind: EventKind;
    title: string;
    description: string;
    venue: string;
    startsAt: string;
    endsAt: string;
    regClosesAt: string;
    capacity: number | null;
    feePaise: number;
    feeBasis: 'person' | 'team';
    upiId: string | null;
  }) {
    return {
      club_id: params.clubId,
      edition_id: params.editionId,
      kind: params.kind,
      title: params.title,
      description: params.description,
      venue: params.venue,
      starts_at: params.startsAt,
      ends_at: params.endsAt,
      reg_closes_at: params.regClosesAt,
      capacity: params.capacity,
      fee_paise: params.feePaise,
      fee_basis: params.feeBasis,
      upi_id: params.upiId,
      members_only: false,
    };
  },
};
