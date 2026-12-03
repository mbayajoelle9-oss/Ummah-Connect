// Workflow : soumission → réception → évaluation → validation/orientation → attribution → suivi → clôture.
const NEXT = {
  SUBMITTED: ['RECEIVED'], RECEIVED: ['EVALUATED'], EVALUATED: ['VALIDATED', 'REFERRED', 'REJECTED'],
  VALIDATED: ['ASSIGNED'], ASSIGNED: ['FOLLOWED', 'CLOSED'], FOLLOWED: ['CLOSED'], REFERRED: ['CLOSED'], REJECTED: ['CLOSED'], CLOSED: [],
};
module.exports = { NEXT };
