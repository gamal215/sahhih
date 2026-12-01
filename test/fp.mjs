// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 جمال أيمن (Gamal Ayman)
// قياس الإنذارات الكاذبة على نص عربي حقيقي (ويكيبيديا). يطبع كل تغيير مع سياقه.
import fs from 'node:fs';
import { check, fix } from '../src/index.js';

const file = process.argv[2];
if (!file) {
  console.error('usage: node test/fp.mjs <corpus.json>');
  process.exit(2);
}
const data = JSON.parse(fs.readFileSync(file, 'utf8'));

// تنظيف بسيط لبقايا الويكي: قوالب، مراجع، وصلات، وسوم، وسطور الجداول
const clean = (s) =>
  s
    .replace(/<ref[^>]*\/>/g, ' ')
    .replace(/<ref[^>]*>[\s\S]*?<\/ref>/g, ' ')
    .replace(/\{\{[^{}]*\}\}/g, ' ')
    .replace(/\[\[(?:ملف|File|تصنيف|Category):[^\]]*\]\]/gi, ' ')
    .replace(/\[\[([^\]|]*)\|([^\]]*)\]\]/g, '$2')
    .replace(/\[\[([^\]]*)\]\]/g, '$1')
    .replace(/\[https?:\/\/[^\]]*\]/g, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/'''?/g, '')
    .replace(/^[|{}!=*#:].*$/gm, ' ')
    .replace(/\|[^|\n]{0,40}\|/g, ' ')
    .replace(/\s+/g, ' ');

let words = 0;
const issues = [], review = [];
for (const [title, raw] of Object.entries(data)) {
  const text = clean(String(raw));
  const r = check(text);
  words += r.words;
  for (const it of r.issues) {
    if (it.review) { review.push({ title, ...it, ctx: text.slice(Math.max(0, it.start - 25), it.end + 25) }); continue; }
    issues.push({ title, ...it, ctx: text.slice(Math.max(0, it.start - 25), it.end + 25) });
  }
}

const per1000 = (issues.length / words) * 1000;
console.log('نص:', Object.keys(data).length, 'مقالة');
console.log('كلمات:', words);
console.log('تغييرات مطبقة:', issues.length, '=', per1000.toFixed(2), 'لكل 1000 كلمة');
console.log('كلمات للمراجعة:', review.length);
const byRule = {};
for (const it of issues) byRule[it.ruleId] = (byRule[it.ruleId] || 0) + 1;
console.log('حسب القاعدة:', JSON.stringify(byRule));
console.log('');
console.log('— التغييرات المطبقة —');
for (const it of issues) console.log(`[${it.title}] ${it.original} → ${it.suggestion}  …${it.ctx}…`);
console.log('');
console.log('— للمراجعة (لا تُطبق تلقائيًا) —');
for (const it of review) console.log(`[${it.title}] ${it.original} → ${it.suggestion}  …${it.ctx}…`);
