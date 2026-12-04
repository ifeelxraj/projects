import { navigation, method } from './signal_school_navigation.mjs';
import { repository } from './signal_school_store.mjs';
import { evaluate, holds, target } from './signal_school_engine.mjs';
import { install } from './signal_school_extensions.mjs';
const db = repository(),
  $ = (id) => document.getElementById(id),
  el = (tag, text = '') =>
    Object.assign(document.createElement(tag), { textContent: text });
const hooks = { case: [], grade: [] };
let courses = [],
  serial = 0,
  current = null,
  marked = new Set(),
  graded = false,
  timer;
function note(s) {
  clearTimeout(timer);
  $('notice').textContent = s;
  timer = setTimeout(() => ($('notice').textContent = ''), 4000);
}
function problem(e) {
  $('alert').hidden = false;
  $('alert').textContent = e.message || 'Could not open the desk.';
}
function listen(id, type, fn) {
  $(id).addEventListener(type, (e) => {
    try {
      Promise.resolve(fn(e)).catch(problem);
    } catch (err) {
      problem(err);
    }
  });
}
function options(select, values, value) {
  select.replaceChildren(
    ...values.map(([id, t]) => {
      const o = el('option', t);
      o.value = id;
      return o;
    }),
  );
  select.value = value;
}
function drawCourses() {
  const focus = document.activeElement?.dataset.course;
  $('course-list').replaceChildren(
    ...courses.map((c, i) => {
      const b = el('button');
      b.className = 'course-link';
      b.type = 'button';
      b.dataset.course = c.id;
      b.setAttribute('aria-current', String(current?.c.id === c.id));
      b.append(el('span', String(i + 1).padStart(2, '0')), el('span', c.title));
      b.onclick = () => open(c.id, c.missions[0].id, 1).catch(problem);
      return b;
    }),
  );
  if (focus)
    $('course-list')
      .querySelector(`[data-course="${focus}"]`)
      ?.focus({ preventScroll: true });
}
const pretty = (q) => Number((q.n / q.d).toFixed(2)).toString();
function sheet() {
  const { c, m, row } = current,
    report = evaluate(c, m, row.x);
  $('gates').replaceChildren(
    ...c.rules.map((r, i) => {
      const wrap = el('div'),
        content = el('div'),
        h = el('h3'),
        reading = el('p', r.fields.map((f, j) => f + ': ' + row.x[i][j]).join(' · ')),
        limit = el('p', 'Gate: ' + target(r, m.limits[i])),
        label = el('label'),
        box = el('input');
      wrap.className = 'gate';
      h.append(
        el('small', String(i + 1).padStart(2, '0')),
        document.createTextNode(r.label),
      );
      reading.className = 'readings';
      limit.className = 'limit';
      const calc = el('details'),
        explain = el('summary', 'Calculation');
      calc.className = 'calculation';
      calc.append(explain, el('span', method(r.op) + ' Equality meets the brief.'));
      content.append(h, reading, limit, calc);
      box.type = 'checkbox';
      box.checked = marked.has(r.id);
      box.id = 'flag-' + r.id;
      box.setAttribute('aria-label', 'Mark ' + r.label + ' as a hold');
      label.className = 'mark';
      label.append(box, document.createTextNode('Hold'));
      box.onchange = () => {
        box.checked ? marked.add(r.id) : marked.delete(r.id);
        if (graded) {
          graded = false;
          $('result').textContent = '';
          sheet();
          $('flag-' + r.id).focus();
        }
      };
      wrap.append(content, label);
      if (graded) {
        const q = report[i],
          p = el('div');
        p.className = 'judge' + (q.ok ? '' : ' hold');
        p.append(
          el('b', q.ok ? 'Clear' : 'Hold'),
          document.createTextNode(
            `${pretty(q)} ${r.unit}. ${r.why}${q.ok ? '' : ' ' + r.repair}`,
          ),
        );
        wrap.append(p);
      }
      return wrap;
    }),
  );
}
async function open(key, id, no) {
  const c = courses.find((k) => k.id === key),
    m = c?.missions.find((v) => v.id === id);
  if (!m || !Number.isInteger(no) || no < 1 || no > 128)
    throw Error('Unknown evidence address.');
  const ticket = ++serial;
  const rows = await db.pack(key, id);
  if (ticket !== serial) return;
  const row = rows[no - 1];
  current = { c, m, no, row, rows };
  marked = new Set();
  graded = false;
  $('alert').hidden = true;
  $('result').textContent = '';
  $('mission-name').textContent = m.name;
  $('brief').textContent = m.brief;
  $('case-scope').textContent = c.scope;
  $('course-tag').textContent = c.group + ' / ' + c.title;
  $('case-no').textContent = 'Case ' + String(no).padStart(3, '0') + ' / 128';
  options(
    $('mission'),
    c.missions.map((m) => [m.id, m.name]),
    id,
  );
  options(
    $('case'),
    rows.map((r, i) => [String(i + 1), String(i + 1).padStart(3, '0')]),
    String(no),
  );
  $('prev').disabled = no === 1;
  $('next').disabled = no === rows.length;
  drawCourses();
  sheet();
  for (const fn of hooks.case) fn(current);
}
function grade() {
  if (!current) return;
  const actual = holds(evaluate(current.c, current.m, current.row.x)),
    missed = actual.filter((k) => !marked.has(k)),
    extra = [...marked].filter((k) => !actual.includes(k));
  graded = true;
  sheet();
  $('result').textContent =
    missed.length + extra.length === 0
      ? `Exact review. ${actual.length} of seven gates on hold.`
      : `Review again: ${missed.length} missed, ${extra.length} marked unnecessarily. Read the evidence notes above.`;
  for (const fn of hooks.grade)
    fn({ id: current.row.id, selected: [...marked], actual, missed, extra });
}
const desk = {
  $,
  el,
  options,
  listen,
  open,
  note,
  get: () => current,
  async lookup(key, id, no) {
    const c = courses.find((k) => k.id === key),
      m = c?.missions.find((v) => v.id === id);
    if (!m || !Number.isInteger(no) || no < 1 || no > 128)
      throw Error('Unknown local case.');
    const rows = await db.pack(key, id);
    return { c, m, no, rows, row: rows[no - 1] };
  },
  courses: () => courses,
  marked: () => [...marked],
  graded: () => graded,
  setMarks(keys) {
    marked = new Set(keys);
    graded = false;
    $('result').textContent = '';
    sheet();
  },
  grade,
  onCase: (fn) => {
    hooks.case.push(fn);
    if (current) fn(current);
  },
  onGrade: (fn) => hooks.grade.push(fn),
  module(id, title, desc) {
    const s = el('section'),
      h = el('h2', title);
    s.className = 'module panel';
    s.id = id;
    s.append(h, el('p', desc));
    $('modules').append(s);
    return s;
  },
  download(name, text, type) {
    const url = URL.createObjectURL(new Blob([text], { type })),
      a = el('a');
    a.href = url;
    a.download = name;
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1500);
  },
};
listen('mission', 'change', () => open(current.c.id, $('mission').value, 1));
listen('case', 'change', () => open(current.c.id, current.m.id, +$('case').value));
listen('prev', 'click', () => open(current.c.id, current.m.id, current.no - 1));
listen('next', 'click', () => open(current.c.id, current.m.id, current.no + 1));
listen('grade', 'click', grade);
listen('clear', 'click', () => desk.setMarks([]));
async function start() {
  courses = await db.courses();
  $('course-count').textContent =
    `${courses.length} courses · ${courses.length * 6} briefs`;
  await open(courses[0].id, courses[0].missions[0].id, 1);
  install(desk);
  navigation(desk);
}
start().catch(problem);
