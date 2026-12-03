const test = require('node:test');
const assert = require('node:assert');
const { tenantFilter, resolveMosqueId } = require('../src/middleware/tenant');

test('super admin voit tout', () => assert.deepStrictEqual(tenantFilter({ role: 'SUPER_ADMIN' }), {}));
test('imam limité à sa mosquée', () => assert.deepStrictEqual(tenantFilter({ role: 'IMAM', mosqueId: 'm1' }), { mosqueId: 'm1' }));
test('imam ne peut pas créer dans une autre mosquée', () => assert.strictEqual(resolveMosqueId({ role: 'IMAM', mosqueId: 'm1' }, 'm2'), 'm1'));
test('utilisateur sans mosquée refusé', () => assert.throws(() => tenantFilter({ role: 'AGENT' })));
