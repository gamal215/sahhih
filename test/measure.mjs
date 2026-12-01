// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 جمال أيمن (Gamal Ayman)
// قياس التغطية على مجموعة الأخطاء: يُصلح أم لا، وإن أصلح فهل الإصلاح صحيح؟
import { check, fix, LEX } from '../src/index.js';
import { ERRORS } from './errors.mjs';

const rows = [];
for (const [wrong, right, type] of ERRORS) {
  const got = fix(wrong).text;
  const flagged = fix(wrong, { review: true }).text === right && got !== right;
  rows.push({ wrong, right, type, got, ok: got === right, flagged, changed: got !== wrong });
}

const byType = {};
for (const r of rows) {
  const t = (byType[r.type] ||= { n: 0, ok: 0, wrongChange: 0, miss: 0 });
  t.n++;
  if (r.ok) t.ok++;
  else if (r.changed) t.wrongChange++;
  else if (r.flagged) t.flagged++;
  else t.miss++;
}

const total = rows.length;
const ok = rows.filter((r) => r.ok).length;
const wrongChange = rows.filter((r) => !r.ok && r.changed);
const miss = rows.filter((r) => !r.ok && !r.changed && !r.flagged);
const flagged = rows.filter((r) => r.flagged);

// القاموس: كل كلمة في القاموس يجب أن تُصلح (هذا هو "التطوير" لا القياس المستقل)
let lexOk = 0;
for (const [wrong, v] of LEX) if (fix(wrong, { review: true }).text === v.c) lexOk++;

console.log('قاموس:', LEX.size, 'مدخلًا؛ يُصلح منها', lexOk);
console.log('مجموعة القياس (خارج القاموس):', total, 'خطأ');
console.log('صحيح:', ok, '(' + Math.round((ok / total) * 100) + '%)');

console.log('مصحح:', ok, '| مُعلَّم للمراجعة:', flagged.length, '| فات:', miss.length);
console.log('غيّر خطأً:', wrongChange.length);
console.log('');
console.log('النوع      العدد  صحيح  مراجعة  غير صحيح  فات');
for (const [t, v] of Object.entries(byType)) {
  console.log(t.padEnd(8), String(v.n).padStart(5), String(v.ok).padStart(6), String(v.flagged).padStart(7), String(v.wrongChange).padStart(9), String(v.miss).padStart(5));
}
console.log('');
console.log('التغييرات الخاطئة:');
for (const r of wrongChange) console.log('  ' + r.wrong + ' -> ' + r.got + '  (الصواب ' + r.right + ')');
console.log('التي فاتت:');
console.log('  ' + miss.map((r) => r.wrong).join(' '));
console.log('المعلَّمة للمراجعة:');
console.log('  ' + flagged.map((r) => r.wrong).join(' '));

// خرج آلي للتوثيق
if (process.argv.includes('--json')) {
  console.log(JSON.stringify({ total, ok, miss: miss.length, wrongChange: wrongChange.length, byType }, null, 2));
}
