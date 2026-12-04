const test = require('node:test');
const assert = require('node:assert');
const { creatableRoles, canManage, needsMosque, generatePassword } = require('../src/services/userPolicy');

const imam = { role: 'IMAM', mosqueId: 'm1' };

test("l'imam ne peut créer que des agents et des assistants sociaux", () => {
  assert.deepStrictEqual(creatableRoles(imam), ['AGENT', 'SOCIAL']);
});
test("un agent ne crée aucun compte", () => assert.deepStrictEqual(creatableRoles({ role: 'AGENT', mosqueId: 'm1' }), []));
test("l'administrateur général peut créer un imam", () => assert.ok(creatableRoles({ role: 'SUPER_ADMIN' }).includes('IMAM')));
test("seul l'administrateur général n'a pas besoin de mosquée", () => {
  assert.strictEqual(needsMosque('SUPER_ADMIN'), false);
  assert.strictEqual(needsMosque('IMAM'), true);
});
test("l'imam gère les comptes de sa mosquée uniquement", () => {
  assert.ok(canManage(imam, { role: 'AGENT', mosqueId: 'm1' }));
  assert.ok(!canManage(imam, { role: 'AGENT', mosqueId: 'm2' }));
});
test("l'imam ne peut pas toucher un imam ni un administrateur général", () => {
  assert.ok(!canManage(imam, { role: 'IMAM', mosqueId: 'm1' }));
  assert.ok(!canManage(imam, { role: 'SUPER_ADMIN' }));
});
test("un imam sans mosquée ne gère personne", () => assert.ok(!canManage({ role: 'IMAM' }, { role: 'AGENT' })));
test('mot de passe provisoire : 14 caractères, sans caractère ambigu, différent à chaque fois', () => {
  const a = generatePassword(), b = generatePassword();
  assert.match(a, /^[A-HJ-NP-Za-km-z2-9]{14}$/);
  assert.notStrictEqual(a, b);
});
