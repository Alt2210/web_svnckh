import type { NetworkEvent } from '../types/domain';

export function bannerEvent(events: NetworkEvent[], now = Date.now()) {
  return events.filter(event => event.is_pinned && event.status === 'published' && event.visibility === 'public'
    && Number.isFinite(Date.parse(event.starts_at)) && Date.parse(event.ends_at) > now)
    .sort((a, b) => Date.parse(a.starts_at) - Date.parse(b.starts_at) || a.id.localeCompare(b.id))[0];
}
