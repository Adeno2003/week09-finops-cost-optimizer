import { defaults, estimate, levers, limits, normalize } from './model.mjs';

const byId = id => document.getElementById(id);
const currency = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });
const money = cents => currency.format(cents / 100);
const form = byId('controls');

for (const [key, value] of Object.entries(defaults)) {
  const field = byId(key);
  field.min = 0;
  field.max = limits[key];
  field.defaultValue = value;
  field.addEventListener('change', () => { field.value = normalize(key, field.value); });
}

for (const [key, [title, detail]] of Object.entries(levers)) {
  byId('levers').insertAdjacentHTML('beforeend',
    `<label class="lever"><input type="checkbox" id="${key}"><span><b>${title}</b><small>${detail}</small></span></label>`);
}

function render() {
  const input = Object.fromEntries(Object.keys(defaults).map(key => [key, normalize(key, byId(key).value)]));
  const options = Object.fromEntries(Object.keys(levers).map(key => [key, byId(key).checked]));
  const baseline = estimate(input);
  const optimized = estimate(input, options);
  const savings = baseline.total - optimized.total;
  byId('baseline').textContent = money(baseline.total);
  byId('optimized').textContent = money(optimized.total);
  byId('savings').textContent = money(savings);
  byId('percent').textContent = (100 * savings / baseline.total).toFixed(1) + '% saved';
  const high = Math.max(baseline.total, optimized.total);
  byId('chart').innerHTML = [['Baseline', baseline], ['Optimized', optimized]].map(([label, scenario]) =>
    `<div><div class="chart-label"><span>${label}</span><b>${money(scenario.total)}</b></div><div class="track" aria-hidden="true"><div class="bar" style="width:${100 * scenario.total / high}%"></div></div></div>`).join('');
  const unitRows = [['Per 10,000 API requests', input.requests, 10000], ['Per 1,000 daily active users', input.users, 1000]];
  byId('units').innerHTML = unitRows.map(([label, denominator, multiplier]) => {
    const format = total => denominator ? money(total * multiplier / denominator) : '—';
    return `<tr><th scope="row">${label}</th><td>${format(baseline.total)}</td><td>${format(optimized.total)}</td></tr>`;
  }).join('');
  byId('breakdown').innerHTML = baseline.rows.map(([name, cents], index) =>
    `<tr><th scope="row">${name}</th><td>${money(cents)}</td><td>${money(optimized.rows[index][1])}</td></tr>`).join('');
}

form.addEventListener('input', render);
form.addEventListener('change', render);
form.addEventListener('reset', () => queueMicrotask(render));
render();
