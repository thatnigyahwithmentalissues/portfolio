// The live site talks to the booking server. The GitHub demo runs the same rules inside the visitor's browser.
import { demo } from './demo.js';
export const LIVE = import.meta.env.MODE === 'live';
async function remote(method, path, data = {}) {
  const get = method === 'GET';
  let r, body;
  try {
    r = await fetch(`/api${path}${get ? `?${new URLSearchParams(data)}` : ''}`, get ? {} : { method, headers: { 'content-type': 'application/json' }, body: JSON.stringify(data) });
    body = await r.json();
  } catch { throw Object.assign(new Error('The booking system is not answering. Try again, or call us.'), { code: 'offline' }); }
  if (!r.ok) throw Object.assign(new Error(body.error), { code: body.code, status: r.status });
  return body;
}
const call = LIVE ? remote : demo;
export const get = (path, data) => call('GET', path, data);
export const post = (path, data) => call('POST', path, data);
