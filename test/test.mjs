// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 جمال أيمن (Gamal Ayman)
import test from 'node:test';
import assert from 'node:assert/strict';
import { check, fix, hamzaSeat, hamzaReason, rulebook, rules, LEX } from '../src/index.js';

// الصورة الخاطئة لكل كلمة سماها جمال، وما يجب أن يقوله السبب
const CASES = [
  ['مساله', 'مسألة', 'الفتحة أقوى من السكون', 'ألف'],
  ['سوال', 'سؤال', 'الضمة أقوى من الفتحة', 'واو'],
  ['مومن', 'مؤمن', 'الضمة أقوى من السكون', 'واو'],
  ['رويه', 'رؤية', 'الضمة أقوى من السكون', 'واو'],
  ['فءة', 'فئة', 'الكسرة أقوى من الفتحة', 'نبرة'],
  ['مايه', 'مئة', 'الكسرة أقوى من الفتحة', 'نبرة'],
  ['بير', 'بئر', 'الكسرة أقوى من السكون', 'نبرة'],
  ['شئ', 'شيء', 'على السطر', 'السطر'],
  ['سماأ', 'سماء', 'على السطر', 'السطر'],
  ['جزاأ', 'جزاء', 'على السطر', 'السطر'],
  ['دافىء', 'دافئ', 'الكسرة', 'نبرة'],
  ['هدوأ', 'هدوء', 'على السطر', 'السطر'],
  ['تباطئ', 'تباطؤ', 'الضمة', 'واو'],
  ['بدئ', 'بدء', 'على السطر', 'السطر'],
];
for (const [bad, good, phrase, seat] of CASES) {
  test('hamza: ' + bad + ' -> ' + good, () => {
    const r = check('هذه كلمة ' + bad + ' هنا');
    assert.equal(r.issues.length, 1);
    assert.equal(r.issues[0].suggestion, good);
    assert.ok(r.issues[0].reason.includes(phrase), r.issues[0].reason);
    assert.ok(r.issues[0].reason.includes(seat), r.issues[0].reason);
  });
  test('correct word untouched: ' + good, () => {
    assert.equal(check('هذه كلمة ' + good + ' هنا').clean, true);
  });
}

test('قوّة has no hamza and is never touched', () => {
  assert.equal(check('قوّة وقوة').clean, true);
});

test('seat arithmetic', () => {
  assert.equal(hamzaSeat('f', 'd'), 'd');
  assert.equal(hamzaSeat('f', 'k'), 'k');
  assert.equal(hamzaSeat('f', 's'), 'f');
  assert.equal(hamzaSeat('s', 'd'), 'd');
  assert.equal(hamzaSeat('f', 'd', true), 'd');
  assert.equal(hamzaSeat('f', 's', true), 's');
});

test('fix applies the corrections', () => {
  assert.equal(fix('الطالب الى المدرسه').text, 'الطالب إلى المدرسة');
});

test('fix is idempotent', () => {
  const once = fix('ذهبة الطالب الى المدرسه , وقرأة الدرس?').text;
  assert.equal(fix(once).applied, 0);
});

// ---------- تاء الفعل الماضي ----------
test('past-tense ta written as ha is fixed', () => {
  for (const [bad, good] of [['ذهبة', 'ذهبت'], ['درسة', 'درست'], ['استخدمة', 'استخدمت'], ['انخفضة', 'انخفضت']]) {
    const r = check(bad);
    assert.equal(r.issues[0].suggestion, good);
    assert.ok(r.issues[0].reason.includes('مفتوحة'));
  }
});
test('form VII/VIII past with ha is fixed by pattern', () => {
  assert.equal(check('انتظرة').issues[0].suggestion, 'انتظرت');
  assert.equal(check('احتاجة').issues[0].suggestion, 'احتاجت');
});
test('nouns that look like verbs are left alone', () => {
  for (const w of ['استمارة', 'استشارة', 'انتفاضة', 'اجتماعية', 'اقتصادية']) {
    assert.equal(check(w).clean, true, w);
  }
});

// ---------- همزة الوصل ----------
test('wasl is written as a plain alif', () => {
  for (const [bad, good] of [['إستخدام', 'استخدام'], ['إجتماع', 'اجتماع'], ['إحترام', 'احترام'], ['إضطرار', 'اضطرار']]) {
    assert.equal(check(bad).issues[0].suggestion, good);
  }
});
test('qat hamza words that look like wasl are not touched', () => {
  for (const w of ['إنتاج', 'إنعام', 'إنسان', 'إفتاء', 'إنشاء']) {
    assert.equal(check(w).clean, true, w);
  }
});

// ---------- حروف الزيادة ----------
test('a prefixed conjunction does not hide the word', () => {
  assert.equal(fix('بالمدرسه وقرأة الدرس', { review: true }).text, 'بالمدرسة وقرأت الدرس');
  // «بالمدرسه» تحتمل «بالمدرسة» و«بمدرسه» أي بمدرِّسه، فتُعلَّم للمراجعة لا تُطبق
  const r = check('بالمدرسه');
  assert.equal(r.issues[0].review, true);
  assert.equal(fix('بالمدرسه').applied, 0);
});

test('the definite article settles the ha/ta question', () => {
  // «ال» لا تجتمع مع هاء الضمير، فـ«المدرسه» خطأ بلا لبس
  assert.equal(fix('ذهبت الى المدرسه').text, 'ذهبت إلى المدرسة');
});

test('كتبة جمع كاتب لا تُمسّ', () => {
  assert.equal(check('الكتبة').clean, true);
});
test('والى is a word of its own', () => {
  assert.equal(check('والى المدرسة').clean, true);
});

// ---------- الترقيم ----------
test('latin punctuation inside arabic text', () => {
  assert.equal(fix('نعم , لكن').text, 'نعم، لكن');
  assert.equal(fix('هل أنت بخير?').text, 'هل أنت بخير؟');
  assert.equal(fix('كلمة,كلمة').text, 'كلمة، كلمة');
});
test('numbers and quotes are not touched', () => {
  assert.equal(check('1,000 ريال').clean, true);
  assert.equal(check('«نعم،» قال').clean, true);
  assert.equal(check('a,b').clean, true);
});

// ---------- الالتباس المعلن ----------
test('ambiguous ha forms are left alone and documented', () => {
  // طالبه = طالبُه أو طالبة، ومعلمه = معلمُه أو معلمة، فلا يصح التصحيح بلا سياق
  for (const w of ['طالبه', 'معلمه', 'كتابه', 'مدرسته']) assert.equal(check(w).clean, true, w);
});

// ---------- ثوابت ----------
test('every correction in the lexicon is itself clean', () => {
  const bad = [];
  for (const [wrong, v] of LEX) if (!check(v.c).clean) bad.push(wrong + '->' + v.c);
  assert.deepEqual(bad, []);
});
test('the rulebook covers every rule with reasons and examples', () => {
  const book = rulebook();
  const ids = new Set(rules().map((r) => r.id));
  assert.ok(book.length >= 8);
  for (const r of book) {
    assert.ok(r.id && r.group && r.title && r.body, r.id);
    assert.ok(r.body.length > 40, r.id);
    assert.ok(Array.isArray(r.examples) && r.examples.length > 0, r.id);
    for (const e of r.examples) {
      assert.ok(e.wrong && e.right && e.reason, r.id);
      assert.notEqual(e.wrong, e.right, r.id);
      assert.equal(check(e.right).clean, true, r.id + ': ' + e.right);
    }
  }
  assert.ok(ids.size === rules().length);
});
test('hamzaReason states the comparison in words', () => {
  assert.ok(hamzaReason('f', 's').includes('الفتحة أقوى من السكون'));
  assert.ok(hamzaReason('s', 'd').includes('الضمة أقوى من السكون'));
  assert.ok(hamzaReason('s', 's', { final: true }).includes('ساكن'));
});

// ---------- توسعة القاموس: فئات جديدة ----------
test('qat hamza on frequent words', () => {
  for (const [bad, good] of [['اول', 'أول'], ['اكل', 'أكل'], ['امس', 'أمس'], ['ابناء', 'أبناء'], ['اسماء', 'أسماء'], ['احمر', 'أحمر'], ['اسبوع', 'أسبوع'], ['انت', 'أنت'], ['ارادة', 'إرادة']]) {
    assert.equal(fix(bad).text, good, bad);
    assert.equal(check(good).clean, true, good);
  }
});
test('madda', () => {
  for (const [bad, good] of [['اخر', 'آخر'], ['الان', 'الآن'], ['ايات', 'آيات'], ['اخرى', 'أخرى']]) {
    const r = fix(bad);
    assert.equal(r.text, good, bad);
    assert.equal(check(good).clean, true, good);
  }
  assert.ok(check('اخر').issues[0].reason.includes('ممدودة'));
});
test('the name of Allah takes two lams', () => {
  for (const [bad, good] of [['اللة', 'الله'], ['للة', 'لله'], ['باللة', 'بالله'], ['واللة', 'والله']]) {
    assert.equal(fix(bad).text, good, bad);
    assert.ok(check(bad).issues[0].reason.includes('الله'));
  }
  assert.equal(check('الله').clean, true);
});
test('final ya not alif maqsura', () => {
  for (const [bad, good] of [['فى', 'في'], ['هى', 'هي'], ['الذى', 'الذي'], ['التى', 'التي']]) {
    assert.equal(fix(bad).text, good, bad);
  }
});
test('waw al-jamaa takes the separating alif', () => {
  for (const [bad, good] of [['كتبو', 'كتبوا'], ['ذهبو', 'ذهبوا'], ['لعبو', 'لعبوا']]) {
    assert.equal(fix(bad).text, good, bad);
    assert.ok(check(bad).issues[0].reason.includes('ألف فارقة'));
  }
  assert.equal(check('كتبوا').clean, true);
});
test('new hamza words carry the comparison', () => {
  const r1 = check('امراة');
  assert.equal(r1.issues[0].suggestion, 'امرأة');
  assert.ok(r1.issues[0].reason.includes('الفتحة أقوى من السكون'));
  assert.equal(fix('خطاه').text, 'خطأ');
  assert.equal(fix('تفاول').text, 'تفاؤل');
  assert.equal(fix('ريس').text, 'رئيس');
  assert.equal(fix('بطىء').text, 'بطيء');
  assert.equal(fix('رئوس').text, 'رؤوس');
  assert.equal(fix('بدايه').text, 'بداية');
  for (const w of ['امرأة', 'خطأ', 'تفاؤل', 'رئيس', 'بطيء', 'رؤوس', 'بداية', 'قراءة', 'نبأ', 'أداء']) {
    assert.equal(check(w).clean, true, w);
  }
});
test('joined phrase in shaa Allah', () => {
  assert.equal(fix('إنشالله').text, 'إن شاء الله');
});
test('new feminine nouns: definite auto-fix, bare goes to review', () => {
  assert.equal(fix('ذهب الى المظله').text, 'ذهب إلى المظلة');
  const r = check('مظله');
  assert.equal(r.issues[0].review, true);
  assert.equal(fix('مظله').applied, 0);
  assert.equal(fix('مظله', { review: true }).text, 'مظلة');
});
test('multi-fix entries state both fixes', () => {
  const r = check('اغنيه');
  assert.equal(r.issues[0].suggestion, 'أغنية');
  assert.ok(r.issues[0].reason.includes('همزة قطع'));
});
