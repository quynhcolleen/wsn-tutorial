import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import { JSDOM } from 'jsdom';

const output = new URL('../dist/', import.meta.url);
const html = await readFile(new URL('index.html', output), 'utf8');
const tick = () => new Promise(resolve => setTimeout(resolve, 0));

async function openGuide(t, { reduced = false } = {}) {
  const dom = new JSDOM(html, {
    url: 'https://guide.test/', runScripts: 'outside-only', pretendToBeVisual: true
  });
  const { window } = dom;
  const { document } = window;
  const hops = [];
  window.matchMedia = () => ({ matches: reduced, addEventListener() {}, removeEventListener() {} });
  window.ResizeObserver = class { observe() {} unobserve() {} disconnect() {} };
  window.scrollTo = () => {};
  window.HTMLDialogElement.prototype.close = function () { this.open = false; };
  window.HTMLElement.prototype.animate = function (frames, options) {
    let finish;
    const finished = new Promise(resolve => { finish = resolve; });
    if (this.matches('.packet-position')) hops.push({ duration: options.duration, finish });
    else finish();
    return { finished, cancel: finish };
  };
  const asset = document.querySelector('script[type="module"]').getAttribute('src');
  window.eval(await readFile(new URL(asset, output), 'utf8'));
  await tick();
  t.after(() => window.close());
  return { document, window, hops };
}

function button(root, label) {
  const found = [...root.querySelectorAll('button')].find(el => el.textContent.trim() === label);
  assert.ok(found, label);
  return found;
}

async function activate(node) {
  assert.ok(!node.disabled);
  node.focus();
  node.click();
  await tick();
}

for (const reduced of [false, true]) {
  test('garden waits for submission and arrival, with reduced motion ' + reduced, async t => {
    const { document, hops } = await openGuide(t, { reduced });
    const garden = document.getElementById('khu-vuon');
    const house = () => garden.querySelector('.garden-readouts > div:last-child dd').textContent;
    await activate(garden.querySelector('.device-action'));
    const options = garden.querySelectorAll('input[type="radio"]');
    const submit = () => button(garden, 'Kiểm tra đáp án');
    assert.equal(submit().disabled, true);
    await activate(options[1]);
    assert.equal(garden.querySelector('.feedback'), null);
    await activate(submit());
    assert.match(document.activeElement.textContent, /Chưa đúng/);
    assert.ok(garden.querySelector('fieldset').disabled);
    assert.match(house(), /Chưa nhận/);
    await activate(button(garden, 'Thử lại'));
    assert.equal(document.activeElement, options[0]);
    await activate(options[0]);
    await activate(submit());
    assert.match(document.activeElement.textContent, /Đúng rồi/);
    assert.match(house(), /Chưa nhận/);
    await activate(button(garden, 'Gửi 28 °C về nhà'));
    if (!reduced) {
      assert.match(house(), /Chưa nhận/);
      assert.equal(hops[0].duration, 800);
      hops.shift().finish();
      await tick();
    }
    assert.match(house(), /28 °C/);
    const stage = garden.querySelector('.progress-label').textContent;
    await activate(button(garden, 'Xem lại lượt gửi'));
    if (!reduced) {
      hops.shift().finish();
      await tick();
    }
    assert.match(house(), /28 °C/);
    assert.match(garden.querySelector('.scene-playback').textContent, /Nhiệt kế → Trong nhà/);
    assert.equal(garden.querySelector('.progress-label').textContent, stage);
    assert.equal(hops.length, 0);
  });
}

test('the last garden step opens the battery lesson', async t => {
  const { document, window } = await openGuide(t, { reduced: true });
  const garden = document.getElementById('khu-vuon');
  const nextLesson = () => garden.querySelector('.actions a[href="#pin"]');
  await activate(button(garden, 'Đo nhiệt độ'));
  await activate(garden.querySelector('input[type="radio"]'));
  await activate(button(garden, 'Kiểm tra đáp án'));
  await activate(button(garden, 'Gửi 28 °C về nhà'));
  const distance = garden.querySelector('#garden-distance');
  distance.value = '26';
  distance.dispatchEvent(new window.Event('input', { bubbles: true }));
  for (const action of ['Đo ở vị trí mới', 'Gửi thử 26 °C', 'Đặt máy ở giữa', 'Gửi tới máy giữa', 'Gửi về nhà']) {
    assert.equal(nextLesson(), null);
    await activate(button(garden, action));
  }
  assert.equal(nextLesson().textContent.trim(), 'Tiếp theo');
  const navigated = new Promise(resolve => window.addEventListener('hashchange', resolve, { once: true }));
  await activate(nextLesson());
  await navigated;
  await tick();
  assert.equal(window.location.hash, '#pin');
  assert.equal(document.activeElement, document.querySelector('#pin h1'));
});

test('printing opens the entire guide and restores the learner’s place', async t => {
  const { window, document } = await openGuide(t);
  const map = () => document.querySelector('#thi-nghiem .map-board');
  const notes = document.querySelector('#pin details');
  assert.equal(map(), null);
  notes.open = true;
  window.dispatchEvent(new window.Event('beforeprint'));
  assert.ok(map());
  assert.ok(document.querySelector('#thi-nghiem .standalone-quiz'));
  assert.ok(document.querySelector('#khu-vuon .note'));
  assert.equal(document.querySelector('main details:not([open])'), null);
  window.dispatchEvent(new window.Event('afterprint'));
  await tick();
  assert.equal(map(), null);
  assert.equal(notes.open, true);
  assert.ok(document.querySelector('main details:not([open])'));
  assert.equal(document.querySelector('.chapter:not([hidden])').id, 'khu-vuon');
});

test('routing separates the choice of mode from the choice of protocol', async t => {
  const { document, window } = await openGuide(t, { reduced: true });
  window.location.hash = 'chon-duong';
  await tick();
  const lab = document.querySelector('#chon-duong .lab');
  const radio = (group, value) => lab.querySelector('input[name="' + group + '"][value="' + value + '"]');
  const preview = () => lab.querySelector('.preview-path')?.textContent;
  assert.ok(radio('route-mode', 'manual').checked);
  assert.equal(radio('route-protocol', 'short'), null);
  assert.equal(button(lab, 'Gửi gói 1').disabled, true);
  await activate(lab.querySelector('.device-action[aria-label^="Nút C"]'));
  assert.ok(radio('manual-route', '1').checked);
  assert.equal(lab.querySelector('.packet-log'), null);

  await activate(radio('route-mode', 'auto'));
  assert.equal(radio('manual-route', '1'), null);
  assert.ok(radio('route-protocol', 'short').checked);
  assert.equal(preview(), 'A → B → Nhà');
  for (const method of ['mte', 'aodv', 'gear']) {
    await activate(radio('route-protocol', method));
    assert.equal(preview(), method === 'gear' ? 'A → C → D → Nhà' : 'A → B → Nhà');
    assert.equal(lab.querySelector('.packet-log'), null);
  }
  const alpha = lab.querySelector('#alpha');
  alpha.value = '1';
  alpha.dispatchEvent(new window.Event('input', { bubbles: true }));
  await tick();
  assert.equal(preview(), 'A → B → Nhà');
  await activate(button(lab, 'Gửi gói 1'));
  assert.equal(lab.querySelectorAll('.packet-log li').length, 1);
  assert.equal(preview(), 'A → C → D → Nhà');
  assert.match(lab.querySelector('.route-status').textContent, /B đã cạn pin/);
  await activate(radio('route-mode', 'manual'));
  assert.equal(lab.querySelector('.packet-log'), null);
  assert.equal(button(lab, 'Gửi gói 1').disabled, true);
  await activate(radio('route-mode', 'auto'));
  assert.ok(radio('route-protocol', 'gear').checked);
});

test('a backdrop click dismisses a panel and a drag from inside keeps it open', async t => {
  const { document, window } = await openGuide(t);
  for (const panel of document.querySelectorAll('dialog')) {
    assert.equal(panel.getAttribute('closedby'), 'any');
    panel.open = true;
    panel.getBoundingClientRect = () => ({ left: 20, top: 20, right: 300, bottom: 400 });
    const body = panel.querySelector('.dialog-scroll');
    const event = (target, type, x) => target.dispatchEvent(
      new window.MouseEvent(type, { bubbles: true, button: 0, clientX: x, clientY: 100 }));
    event(body, 'pointerdown', 200);
    event(body, 'click', 200);
    assert.ok(panel.open);
    event(body, 'pointerdown', 200);
    event(panel, 'click', 320);
    assert.ok(panel.open);
    event(panel, 'pointerdown', 200);
    event(panel, 'click', 200);
    assert.ok(panel.open);
    event(panel, 'pointerdown', 320);
    event(panel, 'click', 320);
    assert.equal(panel.open, false);
  }
});
