const crypto = require('crypto');

// Qui peut créer quels rôles : l'administrateur général crée tout ; l'imam gère l'équipe de SA mosquée.
const ASSIGNABLE = { SUPER_ADMIN: ['SUPER_ADMIN', 'IMAM', 'AGENT', 'SOCIAL'], IMAM: ['AGENT', 'SOCIAL'] };

const creatableRoles = (actor) => ASSIGNABLE[actor.role] ?? [];
const needsMosque = (role) => role !== 'SUPER_ADMIN';

/** L'acteur peut-il modifier ce compte (activation, rôle, mot de passe provisoire) ? */
function canManage(actor, target) {
  if (actor.role === 'SUPER_ADMIN') return true;
  if (actor.role === 'IMAM') {
    return Boolean(actor.mosqueId) && String(target.mosqueId) === String(actor.mosqueId) && ASSIGNABLE.IMAM.includes(target.role);
  }
  return false;
}

// Alphabet sans caractères ambigus (0/O, 1/l/I) pour faciliter la transmission.
const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789';
function generatePassword(length = 14) {
  let out = '';
  for (let i = 0; i < length; i++) out += ALPHABET[crypto.randomInt(ALPHABET.length)];
  return out;
}

module.exports = { creatableRoles, needsMosque, canManage, generatePassword };
