// Aucun envoi n'est simulé : sans fournisseur configuré, le résultat est NO_PROVIDER.
const sms = {
  channel: 'SMS',
  configured: () => process.env.SMS_PROVIDER === 'africastalking' && !!process.env.AT_API_KEY && !!process.env.AT_USERNAME,
  async send(m, _title, body) {
    if (!this.configured()) return { ok: false, error: 'NO_PROVIDER' };
    const r = await fetch('https://api.africastalking.com/version1/messaging', {
      method: 'POST',
      headers: { apiKey: process.env.AT_API_KEY, 'Content-Type': 'application/x-www-form-urlencoded', Accept: 'application/json' },
      body: new URLSearchParams({ username: process.env.AT_USERNAME, to: m.phone, message: body, ...(process.env.AT_SENDER_ID && { from: process.env.AT_SENDER_ID }) }),
    });
    if (!r.ok) return { ok: false, error: `HTTP_${r.status}` };
    const rec = (await r.json())?.SMSMessageData?.Recipients?.[0];
    return rec?.statusCode === 101 ? { ok: true } : { ok: false, error: rec?.status || 'UNKNOWN' };
  },
};
const push = {
  channel: 'PUSH',
  configured: () => !!process.env.FCM_SERVICE_ACCOUNT_JSON_PATH,
  async send(m) {
    if (!this.configured() || !m.pushToken) return { ok: false, error: 'NO_PROVIDER_OR_TOKEN' };
    // TODO: firebase-admin. Payload générique uniquement (jamais de contenu confidentiel sur écran verrouillé).
    return { ok: false, error: 'NOT_IMPLEMENTED' };
  },
};
module.exports = { sms, push };
