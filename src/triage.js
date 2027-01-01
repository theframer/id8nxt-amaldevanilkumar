import { validateSuggestion } from './provider.js';

const normalizeTicket = digits => `SR-${digits}`;
export function extractTickets(text) {
  return [...new Set([...text.matchAll(/\bSR[\s-]*(\d{5})\b/gi)].map(m => normalizeTicket(m[1])))];
}

function riskReasons(text, repeated) {
  const reasons = [];
  if (/aadhaar|aadhar|redacted|passport|password|otp|identity|\b\d{4}[ -]\d{4}[ -]\d{4}\b/i.test(text)) reasons.push('sensitive information');
  if (/[\w.+-]+@[\w.-]+\.[a-z]{2,}|\+\d[\d\s-]{8,}\d/i.test(text)) reasons.push('contact information');
  if (/burning|smoke|fire|shock|electrocut|unsafe|gas leak/i.test(text)) reasons.push('safety concern');
  if (/refund|cancel|payment|invoice|cash|charged|money back/i.test(text)) reasons.push('financial or action request');
  if (/consumer forum|complain|rude|disappointed|again|third mail|nobody showed|leaking again|still waiting/i.test(text)) reasons.push('complaint or escalation');
  if (repeated) reasons.push('repeated ticket contact');
  return reasons;
}

function factualReply(ticket) {
  if (ticket.status === 'scheduled' && ticket.visit_date && ticket.slot) {
    return `Hello, your service visit is listed as scheduled for ${ticket.visit_date}, ${ticket.slot}. The time is a scheduled window. Thank you for contacting Kelvin Home Appliances.`;
  }
  if (ticket.status === 'awaiting_part') {
    return 'Hello, the ticket record shows that your service request is awaiting a part. No visit time is listed. Thank you for contacting Kelvin Home Appliances.';
  }
  return null;
}

export async function processInbox(data, provider = null) {
  if (!Array.isArray(data?.inbox) || !Array.isArray(data?.open_tickets_export?.tickets)) {
    throw new Error('Expected inbox and open_tickets_export.tickets arrays.');
  }
  const tickets = new Map();
  for (const ticket of data.open_tickets_export.tickets) {
    if (!ticket.ticket || tickets.has(ticket.ticket)) throw new Error('Missing or duplicate ticket ID.');
    tickets.set(ticket.ticket, ticket);
  }
  const seen = new Set();
  const results = [];
  for (const mail of data.inbox) {
    if (!mail.id || typeof mail.subject !== 'string' || typeof mail.body !== 'string' || seen.has(`mail:${mail.id}`)) {
      throw new Error('Invalid or duplicate email record.');
    }
    seen.add(`mail:${mail.id}`);
    const text = `${mail.subject}\n${mail.body}`;
    const ids = extractTickets(text);
    const ticket = ids.length === 1 ? tickets.get(ids[0]) : null;
    const repeated = ids.some(id => seen.has(id));
    ids.forEach(id => seen.add(id));
    const reasons = riskReasons(text, repeated);
    const promotional = /\bpartnership\b|\bbook a demo\b|\bplatform used by\b/i.test(text);
    let decision = 'staff_review';
    let draft = null;
    let intent = 'unknown';
    let source = 'rules';
    if (promotional && reasons.length === 0) {
      decision = 'no_reply';
      intent = 'promotional';
    } else {
      if (ids.length !== 1 || !ticket) reasons.push('missing or ambiguous ticket');
      const routine = /status|scheduled|service date|visit|technician|kab|when.*service/i.test(text);
      if (!routine) reasons.push('request outside routine status scope');
      const factual = ticket ? factualReply(ticket) : null;
      if (ticket && !factual) reasons.push('no supported factual reply');
      if (reasons.length === 0 && factual) {
        intent = 'service_status';
        draft = factual;
        decision = 'auto_eligible';
        source = 'template';
      }
      if (provider && reasons.length === 0 && factual) {
        try {
          // Only allowlisted facts are passed. The provider is an explicit opt-in.
          const suggestion = await provider({ subject: mail.subject, body: mail.body,
            ticket: { ticket: ticket.ticket, product: ticket.product, status: ticket.status,
              visit_date: ticket.visit_date, slot: ticket.slot } });
          if (!validateSuggestion(suggestion)) throw new Error('Invalid provider response');
          intent = suggestion.intent;
          draft = suggestion.draft;
          source = 'provider';
          // Free-form model text cannot be verified by the template policy.
          if (draft !== factual || intent !== 'service_status') {
            decision = 'staff_review';
            reasons.push('model draft requires verification');
          }
        } catch {
          decision = 'staff_review';
          draft = null;
          reasons.push('AI provider failed or returned invalid output');
          source = 'provider_error';
        }
      }
    }
    results.push({ message_id: mail.id, matched_ticket_id: ticket?.ticket ?? null,
      intent, decision, risk_reasons: reasons, reply_draft: draft, source });
  }
  return results;
}
