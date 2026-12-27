import test from 'node:test';
import assert from 'node:assert/strict';

// El simulador y el selector de archivos dependen del cierre inmediato del diálogo.
class WelcomeDialog extends EventTarget {
  open = false;
  setAttribute(name, value) { this[name] = value; }
  showModal() { this.open = true; }
  close() { this.open = false; this.dispatchEvent(new Event('close')); }
  remove() { this.removed = true; }
  querySelector() { return {isConnected: false}; }
  click(action) {
    this.closest = () => ({dataset: {gw: action}});
    this.dispatchEvent(new Event('click'));
  }
}

for (const choice of ['demo', 'create', 'setup', 'home', 'escape']) {
  test('Connect IQ · una sola entrada y regreso con ' + choice, async t => {
    const {garminWelcome} = await import('../garmin-welcome.js?test=' + choice);
    const modal = new WelcomeDialog();
    globalThis.document = {
      createElement: tag => { assert.equal(tag, 'dialog'); return modal; },
      body: {append: element => assert.equal(element, modal)}
    };
    t.after(() => { delete globalThis.document; });
    const actions = [];
    const invoke = key => () => actions.push([key, modal.open]);
    const handlers = {demo: invoke('demo'), create: invoke('create'), setup: invoke('setup'), ic: () => ''};
    assert.equal(garminWelcome(handlers), true);
    assert.equal(modal.open, true);
    assert.match(modal.innerHTML, /18 km sin registrarte/);
    assert.match(modal.innerHTML, /Clave de vínculo/);
    assert.match(modal.innerHTML, /trayecto FIT/);
    assert.deepEqual(actions, []);
    if (choice === 'escape') modal.close();
    else modal.click(choice);
    assert.equal(modal.removed, true);
    assert.deepEqual(actions, ['home', 'escape'].includes(choice) ? [] : [[choice, false]]);
    assert.equal(garminWelcome(handlers), false);
  });
}
