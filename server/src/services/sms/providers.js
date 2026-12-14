import { env } from '../../config/env.js';
import { maskPhone } from '../../utils/phone.js';

/**
 * Development provider: prints the message to the server console and reports it as "simulated".
 * Nothing is delivered to a phone, and the delivery log says so.
 */
export const consoleProvider = {
  name: 'console',
  async send({ to, body }) {
    if (!env.isTest) console.log(`[sms:simulated] to ${maskPhone(to)}\n${body}\n`);
    return { status: 'simulated', providerMessageId: null };
  },
};

/** Twilio Programmable Messaging over its REST API (no SDK dependency). */
export const twilioProvider = {
  name: 'twilio',
  async send({ to, body }) {
    const { accountSid, authToken, from, messagingServiceSid } = env.sms.twilio;
    const form = new URLSearchParams({ To: to, Body: body });
    if (messagingServiceSid) form.set('MessagingServiceSid', messagingServiceSid);
    else form.set('From', from);

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), env.sms.timeoutMs);
    try {
      const response = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${encodeURIComponent(accountSid)}/Messages.json`, {
        method: 'POST',
        signal: controller.signal,
        headers: {
          Authorization: `Basic ${Buffer.from(`${accountSid}:${authToken}`).toString('base64')}`,
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: form,
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(`Twilio ${response.status}${data.code ? ` (${data.code})` : ''}: ${data.message ?? 'request failed'}`);
      }
      return { status: 'sent', providerMessageId: data.sid ?? null };
    } catch (error) {
      if (error.name === 'AbortError') throw new Error('Twilio request timed out');
      throw error;
    } finally {
      clearTimeout(timer);
    }
  },
};

export function activeProvider() {
  if (env.sms.provider === 'twilio') return twilioProvider;
  if (env.sms.provider === 'console') return consoleProvider;
  return null;
}
