const { Schema, model, Types } = require('mongoose');
const opts = { timestamps: true };
const ref = (r, extra = {}) => ({ type: Types.ObjectId, ref: r, ...extra });

const Mosque = model('Mosque', new Schema({
  name: { type: String, required: true }, city: String, commune: String, address: String, phone: String,
  // Position géographique (WGS84) : facultative, les deux valeurs vont ensemble.
  lat: { type: Number, min: -90, max: 90 }, lng: { type: Number, min: -180, max: 180 },
  // Estimation déclarée des fidèles ; les inscrits réels sont calculés à partir des membres.
  estimatedFaithful: { type: Number, min: 0 },
  prayerMethod: { type: String, default: 'MWL' },
}, opts));

const User = model('User', new Schema({
  phone: { type: String, unique: true, required: true }, email: String, passwordHash: String,
  role: { type: String, enum: ['SUPER_ADMIN', 'IMAM', 'AGENT', 'SOCIAL', 'MEMBER', 'PARTNER'], required: true },
  mosqueId: ref('Mosque'), memberId: ref('Member'), active: { type: Boolean, default: true },
}, opts));

const consent = new Schema({ type: { type: String, enum: ['FOLLOW_UP', 'SMS', 'WHATSAPP', 'PUSH', 'DATA_PROCESSING'] }, granted: Boolean, at: { type: Date, default: Date.now } }, { _id: false });
const memberSchema = new Schema({
  mosqueId: ref('Mosque', { required: true, index: true }),
  firstName: { type: String, required: true }, lastName: { type: String, required: true },
  phone: { type: String, required: true }, email: String, commune: String,
  locale: { type: String, enum: ['fr', 'ar', 'en', 'ln', 'sw'], default: 'fr' },
  isNewcomer: { type: Boolean, default: true },
  preferredChannel: { type: String, enum: ['PUSH', 'SMS', 'WHATSAPP'], default: 'SMS' },
  fallbackToSms: { type: Boolean, default: true }, unsubscribedAt: Date, pushToken: String,
  consents: [consent], deletedAt: Date,
}, opts);
memberSchema.index({ mosqueId: 1, phone: 1 }, { unique: true });
const Member = model('Member', memberSchema);

const Event = model('Event', new Schema({
  mosqueId: ref('Mosque', { required: true, index: true }),
  category: { type: String, enum: ['PRAYER', 'JUMUAH', 'RAMADAN', 'EID', 'CONFERENCE', 'TEACHING', 'YOUTH', 'GATHERING', 'CHARITY'], required: true },
  title: { type: String, required: true }, description: String, startsAt: { type: Date, required: true, index: true },
  location: String, responsible: String, capacity: Number, registrationOpen: { type: Boolean, default: false },
  registrations: [ref('Member')],
}, opts));

// Présence volontaire : aucun score, aucune sanction dérivée.
const attendanceSchema = new Schema({ eventId: ref('Event', { required: true }), memberId: ref('Member', { required: true }), mosqueId: ref('Mosque', { required: true }), method: { type: String, default: 'APP' } }, opts);
attendanceSchema.index({ eventId: 1, memberId: 1 }, { unique: true });
const Attendance = model('Attendance', attendanceSchema);

const Campaign = model('Campaign', new Schema({
  mosqueId: ref('Mosque', { required: true, index: true }), title: String, body: String,
  channel: { type: String, enum: ['PUSH', 'SMS'] }, fallbackToSms: Boolean, scheduledAt: Date, createdById: ref('User'),
}, opts));

// Une ligne par destinataire = file d'attente persistante (clé d'idempotence unique).
const Delivery = model('Delivery', new Schema({
  campaignId: ref('Campaign', { required: true, index: true }), mosqueId: ref('Mosque', { required: true }),
  memberId: ref('Member', { required: true }), channel: String, canFallback: Boolean,
  status: { type: String, enum: ['QUEUED', 'SENT', 'FAILED', 'FAILED_NO_PROVIDER'], default: 'QUEUED', index: true },
  idempotencyKey: { type: String, unique: true }, attempts: { type: Number, default: 0 },
  runAt: { type: Date, default: Date.now }, error: String, costUsd: Number,
}, opts));

// Suivi bienveillant : AUCUN score. On ne stocke que le message envoyé et le motif volontairement donné.
const FollowUp = model('FollowUp', new Schema({
  mosqueId: ref('Mosque', { required: true, index: true }), memberId: ref('Member', { required: true }),
  sentAt: { type: Date, default: Date.now }, reason: { type: String, enum: ['TRAVEL', 'WORK', 'FAMILY', 'NEED_HELP', 'OTHER', 'PREFER_NOT_SAY'] },
  answeredAt: Date, handledById: ref('User'), report: String,
}, opts));

// Données sociales : collection séparée de la fréquentation religieuse, accès SOCIAL/IMAM uniquement.
const SOCIAL_STATUS = ['SUBMITTED', 'RECEIVED', 'EVALUATED', 'VALIDATED', 'ASSIGNED', 'FOLLOWED', 'CLOSED'];
const SocialRequest = model('SocialRequest', new Schema({
  mosqueId: ref('Mosque', { required: true, index: true }), memberId: ref('Member', { required: true, index: true }),
  category: { type: String, required: true, enum: ['FOOD', 'MEDICAL', 'SCHOOL', 'FINANCIAL', 'ORPHAN', 'WIDOW', 'FAMILY', 'PROFESSIONAL', 'EMERGENCY'] },
  status: { type: String, enum: [...SOCIAL_STATUS, 'REFERRED', 'REJECTED'], default: 'SUBMITTED', index: true },
  details: String, urgent: { type: Boolean, default: false },
  interventions: [{ note: String, kind: String, byId: ref('User'), at: { type: Date, default: Date.now } }],
}, opts));

const AuditLog = model('AuditLog', new Schema({ userId: ref('User'), action: String, entity: String, entityId: String }, opts));

module.exports = { SOCIAL_STATUS, FollowUp, SocialRequest, Mosque, User, Member, Event, Attendance, Campaign, Delivery, AuditLog };
