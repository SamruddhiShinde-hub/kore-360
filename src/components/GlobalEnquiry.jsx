import { useCallback, useEffect, useState } from 'react';
import EventEnquiryModal from './EventEnquiryModal.jsx';
import LeagueEnquiryModal from './LeagueEnquiryModal.jsx';
import { track } from '../lib/analytics.js';

// One app-level event/league brief, so any page (nav, Home, Work profiles,
// articles) can open the real form with context:
//   openEventEnquiry({ service, project, source, league })
const OPEN = 'kore-open-event-enquiry';

export function openEventEnquiry(detail = {}) {
  window.dispatchEvent(new CustomEvent(OPEN, { detail }));
}

export default function GlobalEnquiry() {
  const [state, setState] = useState({ open: false, league: false, service: undefined, project: undefined, support: undefined });

  useEffect(() => {
    const onOpen = (e) => {
      const d = e.detail || {};
      setState({ open: true, league: Boolean(d.league), service: d.service, project: d.project, support: d.support });
      track(d.league ? 'league_enquiry_opened' : 'event_enquiry_opened', { lead_type: d.league ? 'league_management' : 'event', service: d.service || '', source: d.source || 'site' });
    };
    window.addEventListener(OPEN, onOpen);
    return () => window.removeEventListener(OPEN, onOpen);
  }, []);

  const close = useCallback(() => setState((s) => ({ ...s, open: false })), []);

  return (
    <>
      <EventEnquiryModal open={state.open && !state.league} onClose={close} initialService={state.service} initialProject={state.project} />
      <LeagueEnquiryModal open={state.open && state.league} onClose={close} initialSupport={state.support} initialProject={state.project} />
    </>
  );
}
