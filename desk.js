'use strict';

const $ = id => document.getElementById(id);
const zones = {outside: 'Public internet (external)', private: 'College private network', managed: 'Managed service (outside private network)'};
const owners = {student: 'Student', college: 'College', provider: 'Storage provider'};
const labels = {browser: 'Student browser', app: 'Portal application', queue: 'Job queue', worker: 'Preview worker', store: 'Managed object storage'};
const actions = {
  rule: {label: 'Change the app ingress rule', target: 'app', plane: 'config'},
  write: {label: 'Write preview bytes', target: 'store', plane: 'data'},
  read: {label: 'Read design notes', target: null, plane: null},
};
const planes = {config: 'Configuration', data: 'Data'};

function select(id, caption, values, prompt = 'Choose…') {
  const label = document.createElement('label');
  label.htmlFor = id;
  label.textContent = caption;
  const input = document.createElement('select');
  input.setAttribute('aria-label', caption);
  input.id = id;
  input.add(new Option(prompt, ''));
  for (const [value, text] of Object.entries(values)) input.add(new Option(text, value));
  label.append(input);
  return label;
}
function row(parent, ...fields) {
  const div = document.createElement('div');
  div.className = 'row';
  div.append(...fields);
  parent.append(div);
}
for (const [id, name] of Object.entries(labels)) {
  const tr = document.createElement('tr');
  const th = document.createElement('th');
  th.scope = 'row';
  th.textContent = name;
  tr.append(th);
  for (const field of [select(`zone-${id}`, `${name}: zone`, zones), select(`owner-${id}`, `${name}: owner`, owners)]) {
    const td = document.createElement('td');
    const input = field.querySelector('select');
    td.append(input);
    tr.append(td);
  }
  $('components').append(tr);
}
const picks = {};
for (let n = 1; n <= 4; n++) {
  picks[n] = `Hop ${n}`;
  row($('hops'), select(`from-${n}`, `Hop ${n}: from`, labels), select(`to-${n}`, `Hop ${n}: to`, labels));
}
const boundaryNames = ['Internet → college network', 'College network → managed service'];
for (const [i, name] of boundaryNames.entries()) {
  const number = i + 1;
  const block = document.createElement('div');
  block.className = 'choice';
  const title = document.createElement('strong');
  title.textContent = `B${number} · ${name}`;
  block.append(title, select(`cross-${number}`, `B${number}: crossing hop`, picks));
  row(block, select(`left-${number}`, `B${number}: source owner`, owners), select(`right-${number}`, `B${number}: receiving owner`, owners));
  $('boundaries').append(block);
}
for (const n of [1, 2]) {
  const field = document.createElement('fieldset');
  const legend = document.createElement('legend');
  legend.textContent = `Action label ${n}`;
  field.append(legend, select(`verb-${n}`, `Action ${n}: operation`, Object.fromEntries(Object.entries(actions).map(([id, v]) => [id, v.label]))));
  row(field, select(`target-${n}`, `Action ${n}: target`, labels), select(`plane-${n}`, `Action ${n}: type`, planes));
  $('actions').append(field);
}

const read = id => $(id).value;
const components = Object.keys(labels);
const range = [1, 2, 3, 4];
let current = null;
let report = null;
let busy = false;
const noteFields = ['difference', 'limit', 'ai'];
const canPrint = () => Boolean(current && report?.pass && !busy && noteFields.every(id => read(id).trim()));
const state = () => ({
  boxes: Object.fromEntries(components.map(id => [id, {zone: read(`zone-${id}`), owner: read(`owner-${id}`)}])),
  hops: range.map(n => [read(`from-${n}`), read(`to-${n}`)]),
  boundaries: [1, 2].map(n => ({hop: Number(read(`cross-${n}`)), left: read(`left-${n}`), right: read(`right-${n}`)})),
  actions: [1, 2].map(n => [read(`verb-${n}`), read(`target-${n}`), read(`plane-${n}`)]),
});

async function runPortal() {
  const id = 'upload-' + Array.from(crypto.getRandomValues(new Uint8Array(6)), x => x.toString(16).padStart(2, '0')).join('');
  const filename = 'synthetic-library-notice.txt';
  const sample = new Blob(['Synthetic campus notice. No personal data.\n'], {type: 'text/plain'});
  const visited = new Map(), hops = [], jobs = [], stored = new Map();
  function register(key, zone, owner) { visited.set(key, {zone, owner}); }
  function send(from, to, verb, payload, receive) {
    if (!visited.has(from) || !visited.has(to)) throw new Error('Two active components are required for a hop.');
    hops.push({from, to, verb});
    return receive(payload);
  }
  register('browser', 'outside', 'student');
  register('app', 'private', 'college');
  register('queue', 'private', 'college');
  register('worker', 'private', 'college');
  register('store', 'managed', 'provider');
  send('browser', 'app', 'Submit synthetic file', {filename, sample}, payload =>
    send('app', 'queue', 'Enqueue preview job', payload, job => jobs.push(job)));
  // Yield between accepting the upload and processing the queued work.
  await Promise.resolve();
  const preview = await send('queue', 'worker', 'Deliver queued job', jobs.shift(), async job => ({
    key: `preview-${job.filename}`, text: 'Preview: ' + (await job.sample.text()).trim(),
  }));
  send('worker', 'store', 'Store processed preview', preview, entry => stored.set(entry.key, entry.text));
  if (jobs.length || !stored.get(preview.key)?.startsWith('Preview: Synthetic campus notice.')) throw new Error('Preview was not stored.');
  return {id, filename, objectKey: preview.key, bytes: new Blob([stored.get(preview.key)]).size, boxes: Object.fromEntries(visited), hops};
}

function inventory(run) {
  return [`LOCAL RESULT · browser simulation`, `Run: ${run.id}`, `Input: ${run.filename}`, `Stored preview: ${run.objectKey} (${run.bytes} bytes)`, '',
    'COMPONENT | DECLARED CLOUD ZONE | COMPONENT OWNER',
    ...Object.entries(run.boxes).map(([id, c]) => `${labels[id]} | ${zones[c.zone]} | ${owners[c.owner]}`), '',
    'OBSERVED LOCAL HOPS (ONE DIRECTION)',
    ...run.hops.map(({from, to, verb}, i) => `${i + 1}. ${labels[from]} → ${labels[to]} | ${verb}`), '',
    'Local operations observed. Cloud zones and owners are model declarations; no cloud controls were tested.', ''].join('\n');
}
function check(run, draft) {
  const wrongBoxes = components.filter(id => draft.boxes[id].zone !== run.boxes[id].zone || draft.boxes[id].owner !== run.boxes[id].owner);
  const wrongHops = run.hops.flatMap(({from, to}, i) => draft.hops[i][0] === from && draft.hops[i][1] === to ? [] : [i + 1]);
  const crossings = run.hops.flatMap(({from, to}, i) => run.boxes[from].zone === run.boxes[to].zone ? [] : [{hop: i + 1, left: run.boxes[from].owner, right: run.boxes[to].owner}]);
  const wrongCrossings = crossings.flatMap((b, i) => ['hop', 'left', 'right'].every(k => b[k] === draft.boundaries[i][k]) ? [] : [`B${i + 1}`]);
  const used = new Set();
  const actionOK = draft.actions.every(([verb, target, plane]) => {
    const operation = actions[verb];
    if (!operation || operation.target !== target || operation.plane !== plane || used.has(plane)) return false;
    used.add(plane);
    return true;
  });
  const verdicts = [
    ['Components and owners', !wrongBoxes.length, `Compare: ${wrongBoxes.map(id => labels[id]).join(', ')}`],
    ['Upload hops', !wrongHops.length, `Compare hop(s): ${wrongHops.join(', ')}`],
    ['Boundary hops and both owners', !wrongCrossings.length, `Compare: ${wrongCrossings.join(', ')}`],
    ['One configuration and one data action', actionOK, 'Compare the operation, its target and its type; use each type once.'],
  ];
  const pass = verdicts.every(([, ok]) => ok);
  return {pass, text: ['LOCAL RESULT · portal diagram check', `Run: ${run.id}`,
    ...verdicts.map(([name, ok, hint]) => `${name}: ${ok ? 'Pass' : 'Fail | ' + hint}`),
    `Overall: ${pass ? 'Pass' : 'Fail'}`, '', 'Compared this draft with the running local model. Diagram readability and notes still need review.',
    'The configuration label describes a proposed action. No provider controls were tested.', ''].join('\n')};
}

function diagram(draft, run) {
  const made = Object.values(draft.boxes).filter(c => c.zone).length;
  const chartZones = ['outside', 'private', 'managed'];
  const visibleZones = [...chartZones, ...(made === components.length ? [] : ['pending'])];
  const titles = {outside: 'Public internet', private: 'College private network', managed: 'Managed service', pending: 'Not placed'};
  const subtitles = {outside: 'Outside the college network', private: 'Application and internal services', managed: 'Outside the private network', pending: 'Select a network zone above'};
  const zoneX = {outside: 22, private: 300, managed: 778, pending: 22};
  const zoneW = {outside: 238, private: 439, managed: 278, pending: 1034};
  const buckets = Object.fromEntries(visibleZones.map(z => [z, components.filter(id => (draft.boxes[id].zone || 'pending') === z)]));
  const count = Math.max(3, ...chartZones.map(z => buckets[z].length));
  const bottom = 155 + count * 92;
  const pendingHeight = buckets.pending ? 121 : 0;
  const footer = bottom + pendingHeight + 20;
  const positions = {};
  for (const zone of visibleZones) buckets[zone].forEach((id, i) => {
    positions[id] = {zone, x: zone === 'pending' ? 36 + i * 202 : zoneX[zone] + (zoneW[zone] - 210) / 2,
      y: zone === 'pending' ? bottom + 51 : zone === 'managed' && buckets[zone].length === 1 ? 322 : 138 + i * 92,
      width: zone === 'pending' ? 193 : 210};
  });
  const text = (x, y, value, size = 14, fill = '#21384d', weight = 500) => `<text x="${x}" y="${y}" fill="${fill}" font-size="${size}" font-weight="${weight}">${value}</text>`;
  const bg = {outside: '#eef4fa', private: '#e7f3f0', managed: '#fdf2e1', pending: '#f2f5f8'};
  const region = visibleZones.map(z => {
    const y = z === 'pending' ? bottom + 7 : 69;
    const h = z === 'pending' ? 109 : bottom - 69;
    return `<rect x="${zoneX[z]}" y="${y}" width="${zoneW[z]}" height="${h}" rx="12" fill="${bg[z]}" stroke="#9ab0c0" stroke-dasharray="6 4"/>` +
      text(zoneX[z]+14, y+23, titles[z], 17, '#20364a', 700) + text(zoneX[z]+14, y+42, subtitles[z], 12);
  }).join('');
  const arrows = draft.hops.map(([from, to], i) => {
    if (!from || !to || from === to) return '';
    const a = positions[from], b = positions[to];
    let ax, ay, bx, by, path, dx, dy;
    if (a.zone === b.zone && a.zone !== 'pending') {
      const down = a.y < b.y;
      ax = a.x + a.width / 2; bx = b.x + b.width / 2;
      ay = a.y + (down ? 54 : 0); by = b.y + (down ? 0 : 54);
      path = `M${ax},${ay} V${by}`;
      dx = ax + 13; dy = (ay + by) / 2 + 4;
    } else {
      const right = a.x < b.x;
      ax = a.x + (right ? a.width : 0); bx = b.x + (right ? 0 : b.width);
      ay = a.y + 27; by = b.y + 27;
      const mid = (ax + bx) / 2;
      path = `M${ax},${ay} H${mid} V${by} H${bx}`;
      dx = mid + 7; dy = Math.min(ay, by) - 8;
    }
    const badges = draft.boundaries.flatMap((b, j) => b.hop === i + 1 ? [`B${j + 1}`] : []);
    return `<path d="${path}" stroke="${badges.length ? '#9a5118' : '#355775'}" stroke-width="2.5" fill="none" marker-end="url(#arrow)"/>` +
      text(dx, dy, [i + 1, ...badges].join(' · '), 13, '#784110', 700);
  }).join('');
  const boxes = components.map(id => {
    const {x, y, width} = positions[id];
    return `<rect x="${x}" y="${y}" width="${width}" height="54" rx="8" fill="#fff" stroke="#537589" stroke-width="1.3"/>` +
      text(x+10, y+21, labels[id], 15, '#20364a', 700) + text(x+10, y+41, `Owner: ${owners[draft.boxes[id].owner] || 'not chosen'}`, 13);
  }).join('');
  const boundaryKey = draft.boundaries.map((b, i) => text(30, footer+23+i*20,
    `B${i+1} · ${boundaryNames[i]} · ${owners[b.left] || '?'} → ${owners[b.right] || '?'} · ${b.hop ? `hop ${b.hop}` : 'no hop'}`, 13)).join('');
  const actionsKey = draft.actions.map(([verb, target, plane], i) => text(30, footer+78+i*20,
    `${planes[plane] || 'Action ' + (i+1)} · ${actions[verb]?.label || 'not chosen'} · target: ${labels[target] || 'not chosen'}`, 13)).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="diag-title" width="1080" height="${footer+113}" viewBox="0 0 1080 ${footer+113}">` +
    `<title id="diag-title">Portal cloud diagram with zones, owners, upload hops, trust boundaries and action labels</title><defs><marker id="arrow" markerWidth="8" markerHeight="8" refX="8" refY="4" orient="auto"><path d="M0 0L8 4L0 8Z" fill="#355775"/></marker></defs><rect width="100%" height="100%" fill="#fff"/><g font-family="Arial,sans-serif">` +
    text(22, 30, 'Portal upload · proposed cloud layout', 21, '#142d42', 700) + text(22, 52, 'STATIC REVIEW · ' + (run?.id || 'No local upload yet'), 13) +
    region + arrows + boxes + `<rect x="22" y="${footer}" width="1034" height="104" rx="9" fill="#f3f7fa" stroke="#aebfcc"/>` + boundaryKey + actionsKey + '</g></svg>';
}

function refresh() {
  $('diagram').innerHTML = diagram(state(), current);
  $('inventory').disabled = !current || busy;
  $('check').disabled = !current || busy;
  $('print').disabled = !canPrint();
  $('submission').replaceChildren();
}
function clearReport() {
  report = null;
  $('check-text').textContent = '';
  $('check-panel').hidden = true;
  $('status').dataset.state = '';
  $('export-status').textContent = '';
}
function download(name, content, mime = 'text/plain') {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(content instanceof Blob ? content : new Blob([content], {type: mime}));
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
for (const field of document.querySelectorAll('select')) field.addEventListener('change', () => {
  if (report) {
    clearReport();
    $('status').textContent = 'Diagram edited. Rerun the check before exporting.';
  }
  refresh();
});
for (const id of noteFields) $(id).addEventListener('input', refresh);
$('run').addEventListener('click', async () => {
  if (busy) return;
  busy = true;
  $('run').disabled = true;
  clearReport();
  current = null;
  $('inventory-panel').hidden = true;
  $('status').textContent = 'Running the synthetic upload…';
  refresh();
  try {
    current = await runPortal();
    $('inventory-text').textContent = inventory(current);
    $('inventory-panel').hidden = false;
    $('status').textContent = `${current.id} stored a synthetic preview. Inspect and export this run’s inventory.`;
  } catch {
    $('status').textContent = 'The local upload did not complete. Reopen the extracted index.html and try again.';
  } finally {
    busy = false;
    $('run').disabled = false;
    refresh();
  }
});
$('inventory').addEventListener('click', () => { if (current) download('portal-inventory.txt', inventory(current)); });
$('check').addEventListener('click', () => {
  if (!current) return;
  report = check(current, state());
  $('check-text').textContent = report.text;
  $('check-panel').hidden = false;
  $('check-panel').open = true;
  $('status').dataset.state = report.pass ? 'pass' : 'fail';
  $('status').textContent = report.pass ? 'Overall: Pass. Finish your notes, then save one PDF.' : 'Overall: Fail. Compare the indicated lines with the inventory, then check again.';
  refresh();
});
function preparePrint() {
  const submission = $('submission');
  submission.replaceChildren();
  function text(parent, tag, content) {
    const el = document.createElement(tag);
    el.textContent = content;
    parent.append(el);
  }
  if (!canPrint()) {
    text(submission, 'h1', 'Evidence not ready');
    text(submission, 'p', 'Return to the Desk. Complete the notes and run a passing result check after your last edit. Do not submit this page.');
    return;
  }
  const map = document.createElement('section');
  text(map, 'h1', 'Portal Cloud Diagram');
  text(map, 'p', `Run: ${current.id} · Static review`);
  const image = $('diagram').querySelector('svg').cloneNode(true);
  for (const node of image.querySelectorAll('[id]')) {
    const before = node.id;
    node.id = `print-${before}`;
    for (const link of image.querySelectorAll('[marker-end]')) if (link.getAttribute('marker-end') === `url(#${before})`) link.setAttribute('marker-end', `url(#${node.id})`);
    if (image.getAttribute('aria-labelledby') === before) image.setAttribute('aria-labelledby', node.id);
  }
  map.append(image);
  text(map, 'h2', 'Notes');
  for (const [id, heading] of [['difference','Difference from the library · Static review'], ['limit','What the run shows and its limit · Local result'], ['ai','AI assistance']]) {
    text(map, 'h3', heading);
    text(map, 'p', read(id).trim());
  }
  const evidence = document.createElement('section');
  evidence.className = 'print-evidence';
  text(evidence, 'h1', 'Inventory and Result Check');
  text(evidence, 'p', `Run: ${current.id} · Local result`);
  text(evidence, 'h2', 'Running component and network inventory');
  text(evidence, 'pre', inventory(current));
  text(evidence, 'h2', 'Result-check log');
  text(evidence, 'pre', report.text);
  submission.append(map, evidence);
}
window.addEventListener('beforeprint', preparePrint);
$('print').addEventListener('click', () => {
  if (!canPrint()) return;
  preparePrint();
  window.print();
  $('export-status').textContent = 'If you saved the PDF, open it and verify both pages and the run ID before uploading.';
});
refresh();
