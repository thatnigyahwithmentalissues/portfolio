import { contacts } from './util.js';
/** Sends an approved template: velora_booking_new, velora_booking_changed or velora_booking_cancelled. */
export async function send(env, target, { kind, params, link }) {
  const to = contacts(env)[target]?.phone;
  if (!to) throw new Error(`No WhatsApp number set for ${target}`);
  const text = (t) => ({ type: 'text', text: String(t) });
  const components = [{ type: 'body', parameters: params.map(text) }];
  if (kind !== 'cancelled') components.push({ type: 'button', sub_type: 'url', index: '0', parameters: [text(link)] });
  const r = await fetch(`https://graph.facebook.com/${env.WHATSAPP_API_VERSION || 'v23.0'}/${env.WHATSAPP_PHONE_ID}/messages`, {
    method: 'POST', headers: { authorization: `Bearer ${env.WHATSAPP_TOKEN}`, 'content-type': 'application/json' },
    body: JSON.stringify({ messaging_product: 'whatsapp', to, type: 'template', template: { name: `velora_booking_${kind}`, language: { code: 'en' }, components } }),
  });
  if (!r.ok) throw new Error(`WhatsApp ${r.status}`);
}
