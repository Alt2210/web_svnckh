import { useEffect, useState } from 'react';
import { bannerEvent } from '../lib/event-banner';
import { dateLabel, type NetworkEvent } from '../types/domain';

export function EventAnnouncement({ events }: { events: NetworkEvent[] }) {
  const [now, setNow] = useState(() => Date.now());
  const event = bannerEvent(events, now);
  useEffect(() => {
    const refresh = () => setNow(Date.now());
    // Long deadlines are capped to the browser's maximum timer duration.
    const timer = event ? window.setTimeout(refresh, Math.min(2_147_483_647, Math.max(1, Date.parse(event.ends_at) - Date.now()))) : undefined;
    window.addEventListener('focus', refresh);
    document.addEventListener('visibilitychange', refresh);
    return () => { window.clearTimeout(timer); window.removeEventListener('focus', refresh); document.removeEventListener('visibilitychange', refresh); };
  }, [event, now]);
  if (!event) return null;
  const closesAt = event.form_enabled ? event.form_closes_at : event.registration_closes_at;
  return <aside className="landing-forum-banner" aria-label="Thông báo sự kiện được ghim"><div><strong>{event.title}</strong><p>{dateLabel(event.starts_at)}{event.location && ` tại ${event.location}.`}{closesAt && Number.isFinite(Date.parse(closesAt)) && ` Hạn ${event.form_enabled ? 'nộp hồ sơ' : 'đăng ký'}: ${dateLabel(closesAt)} (giờ Việt Nam).`}</p></div><a className="button button-yellow" href={`#/hoat-dong/${event.id}`}>Thông tin &amp; {event.form_enabled ? 'nộp hồ sơ' : 'đăng ký'} <span aria-hidden="true">↗</span></a></aside>;
}
