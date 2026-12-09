const frame = document.createElement('iframe');
frame.title = 'Dashboard test viewport';
frame.style.cssText = 'position:absolute;left:-3000px;top:0;width:1920px;height:1080px;border:0';
const loaded = new Promise(resolve => frame.addEventListener('load', resolve, { once: true }));
frame.src = './';
document.body.append(frame);
await loaded;

const doc = frame.contentDocument;
const find = id => doc.getElementById(id);
const amount = id => find(id).textContent;
const expect = (actual, expected) => {
  if (actual !== expected) throw new Error(`Expected ${expected}, got ${actual}`);
};
const results = document.querySelector('#results');

async function test(name, check) {
  const item = document.createElement('li');
  try {
    await check();
    item.textContent = `PASS · ${name}`;
  } catch (error) {
    item.textContent = `FAIL · ${name} · ${error.message}`;
  }
  results.append(item);
}

function setInput(id, value) {
  const input = find(id);
  input.value = value;
  input.dispatchEvent(new Event('input', { bubbles: true }));
  input.dispatchEvent(new Event('change', { bubbles: true }));
}

await test('Baseline sum and four independent levers', () => {
  expect(amount('baseline'), '$1,417.14');
  const sum = Array.from(doc.querySelectorAll('#breakdown td:nth-child(2)'))
    .reduce((total, cell) => total + Number(cell.textContent.replace(/[^0-9]/g, '')), 0);
  expect(sum, 141714);
  const expected = { rightsize: '$243.82', commitment: '$121.91', endpoint: '$101.25', lifecycle: '$25.44' };
  for (const [id, savings] of Object.entries(expected)) {
    find(id).click();
    expect(amount('savings'), savings);
    find(id).click();
  }
  for (const id of Object.keys(expected)) find(id).click();
  expect(amount('optimized'), '$985.68');
  expect(amount('savings'), '$431.46');
  expect(98568 + 43146, sum);
});

await test('Zero, negative and maximum inputs', () => {
  for (const id of ['traffic', 'requests', 'users']) setInput(id, 0);
  expect(doc.querySelectorAll('#units td')[0].textContent, '—');
  setInput('traffic', -5);
  expect(find('traffic').value, '0');
  setInput('traffic', 10001);
  setInput('requests', 1000000000);
  setInput('users', 10000000);
  expect(find('traffic').value, '10000');
  expect(doc.body.innerText.includes('NaN'), false);
});

await test('Reset restores inputs, switches and metrics', async () => {
  doc.querySelector('button[type=reset]').click();
  await new Promise(resolve => setTimeout(resolve, 0));
  expect(find('traffic').value, '2000');
  expect(find('requests').value, '15000000');
  expect(find('users').value, '50000');
  expect(doc.querySelectorAll('input:checked').length, 0);
  expect(amount('optimized'), '$1,417.14');
  expect(amount('savings'), '$0.00');
});

for (const [width, height] of [[1920, 1080], [390, 844], [320, 844]]) {
  await test(`Responsive layout at ${width} × ${height}`, () => {
    frame.style.width = `${width}px`;
    frame.style.height = `${height}px`;
    expect(frame.contentWindow.innerWidth, width);
    const root = doc.documentElement;
    expect(root.scrollWidth <= root.clientWidth, true);
    expect(frame.contentWindow.getComputedStyle(doc.querySelector('.workspace')).gridTemplateColumns.split(' ').length,
      width < 720 ? 1 : 2);
  });
}

await test('Dashboard and first-party assets return HTTP 200', async () => {
  const responses = await Promise.all(['./', 'style.css', 'app.mjs', 'model.mjs'].map(path => fetch(path)));
  for (const response of responses) expect(response.status, 200);
});

frame.remove();
