const { AuditLog } = require('../models');
module.exports = (userId, action, entity, entityId) => AuditLog.create({ userId, action, entity, entityId: String(entityId ?? '') });
