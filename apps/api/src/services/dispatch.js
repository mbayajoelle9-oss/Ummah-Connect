const { Campaign, Delivery, Member } = require('../models');
const { sms, push } = require('./providers');

const lastConsent = (m, type) => [...m.consents].filter((c) => c.type === type).sort((a, b) => b.at - a.at)[0]?.granted === true;

async function createCampaign(user, mosqueId, d) {
  const campaign = await Campaign.create({ ...d, mosqueId, createdById: user.sub, scheduledAt: d.scheduledAt ? new Date(d.scheduledAt) : undefined });
  const members = await Member.find({ mosqueId, deletedAt: null, unsubscribedAt: null });
  let queued = 0;
  for (const m of members) {
    const smsOk = lastConsent(m, 'SMS');
    if (d.channel === 'SMS' && !smsOk) continue; // SMS exige un consentement actif
    const key = `${campaign._id}:${m._id}:${d.channel}`;
    const res = await Delivery.updateOne({ idempotencyKey: key }, { $setOnInsert: {
      campaignId: campaign._id, mosqueId, memberId: m._id, channel: d.channel, idempotencyKey: key,
      canFallback: d.fallbackToSms && m.fallbackToSms && smsOk, runAt: campaign.scheduledAt || new Date(),
    } }, { upsert: true });
    if (res.upsertedCount) queued++;
  }
  return { campaignId: campaign._id, queued };
}

/** Traite un lot de livraisons dues. Retry exponentiel (max 3 tentatives). */
async function processBatch(limit = 20) {
  for (let i = 0; i < limit; i++) {
    // Réservation atomique : évite les doubles envois entre workers.
    const d = await Delivery.findOneAndUpdate({ status: 'QUEUED', runAt: { $lte: new Date() } }, { $inc: { attempts: 1 }, $set: { runAt: new Date(Date.now() + 60_000) } }, { sort: { runAt: 1 }, new: true });
    if (!d) return;
    const [campaign, member] = await Promise.all([Campaign.findById(d.campaignId), Member.findById(d.memberId)]);
    let provider = d.channel === 'SMS' ? sms : push;
    const run = (p) => (p.configured() ? p.send(member, campaign.title, campaign.body) : { ok: false, error: 'NO_PROVIDER' });
    let r = await run(provider);
    if (!r.ok && d.channel === 'PUSH' && d.canFallback) { provider = sms; r = await run(provider); }
    const noProvider = !r.ok && r.error.startsWith('NO_PROVIDER');
    const final = r.ok ? 'SENT' : noProvider || d.attempts >= 3 ? (noProvider ? 'FAILED_NO_PROVIDER' : 'FAILED') : 'QUEUED';
    await Delivery.updateOne({ _id: d._id }, { status: final, channel: provider.channel, error: r.error, costUsd: r.costUsd,
      ...(final === 'QUEUED' && { runAt: new Date(Date.now() + 5000 * 2 ** d.attempts) }) });
  }
}
const startWorker = (ms = 5000) => setInterval(() => processBatch().catch(console.error), ms);
module.exports = { createCampaign, processBatch, startWorker };
