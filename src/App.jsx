import { useEffect } from 'react';
import { boot } from './crm/app/boot.js';
import './crm/views/index.js'; // registers every screen (dashboard, leads, orders…)
import './crm/app/actions.js'; // registers click / input / drag handlers
import './crm/app/actions2.js'; // roles, templates, autopilot, site visits, suppliers, goals
import './crm/app/billingActions.js'; // billing: estimates, invoices, receipts, work orders, PDF and WhatsApp

// React owns these three containers; the CRM engine renders everything inside them.
export default function App() {
  useEffect(() => {
    boot();
  }, []);

  return (
    <>
      <div id="app" />
      <div className="ov" id="ov" hidden />
      <div id="tt" />
    </>
  );
}
