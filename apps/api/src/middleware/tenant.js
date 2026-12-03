/** Filtre de tenant : SUPER_ADMIN voit tout, les autres uniquement leur mosquée. */
function tenantFilter(user) {
  if (user.role === 'SUPER_ADMIN') return {};
  if (!user.mosqueId) throw Object.assign(new Error('Aucune mosquée associée'), { status: 403 });
  return { mosqueId: user.mosqueId };
}
function resolveMosqueId(user, requested) {
  if (user.role === 'SUPER_ADMIN') {
    if (!requested) throw Object.assign(new Error('mosqueId requis'), { status: 400 });
    return requested;
  }
  if (!user.mosqueId) throw Object.assign(new Error('Aucune mosquée associée'), { status: 403 });
  return user.mosqueId;
}
module.exports = { tenantFilter, resolveMosqueId };
