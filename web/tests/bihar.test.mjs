// «Бихар аль-анвар»: разбор файла OpenITI, упрощённое письмо для поиска, подсветка найденного.
// Запуск: npm test (нужен Node 22+: тесты импортируют .ts)
import assert from "node:assert/strict";
import { test } from "node:test";
import { foldAr } from "../lib/haqq/arabic.ts";
import { foldSearch, pageText, parseBihar, splitHead, tocLabel, volumeToc } from "../lib/bihar/parse.mjs";
import { marks, phraseRe, terms, wordRe } from "../lib/bihar/query.ts";

const RAW = `######OpenITI#
#META# 020.BookTITLE	:: بحار الأنوار
#META#Header#End#
# بسم الله الرحمن الرحيم الحمد لله ms00001 الذي
~~جعلنا من المتمسكين (1) بولاية أمير المؤمنين.
PageV01P001
### || * (كتاب العقل والعلم والجهل) *
### ||| {باب 1} * (فضل العقل وذم الجهل) * 1 - الكافي: عن أبي جعفر عليه السلام قال:
# لما خلق الله العقل استنطقه.
PageV01P002
### | [المجلد الثاني]
# (7) في (ك): خطابا.
# قال رسول الله صلى الله عليه وآله يوم غدير خم: من كنت مولاه فعلي مولاه.
PageV02P001
`;

test("метка страницы закрывает страницу, номера сносок и вехи убраны", () => {
  const { vols, dropped } = parseBihar(RAW);
  assert.deepEqual([...vols.keys()], [1, 2]);
  const [p1, p2] = vols.get(1).pages;
  assert.equal(p1.p, 1);
  assert.equal(p1.b[0], "بسم الله الرحمن الرحيم الحمد لله الذي جعلنا من المتمسكين بولاية أمير المؤمنين.");
  // заголовок отделён от начала хадиса, украшения убраны в оглавлении
  assert.deepEqual(p2.b.slice(0, 3), [{ h: "* (كتاب العقل والعلم والجهل) *", l: 2 }, { h: "{باب 1} * (فضل العقل وذم الجهل) *", l: 3 }, "1 - الكافي: عن أبي جعفر عليه السلام قال:"]);
  assert.deepEqual(volumeToc(vols.get(1)).map((x) => x.t), ["كتاب العقل والعلم والجهل", "باب 1 — فضل العقل وذم الجهل"]);
  // метка тома не попадает в текст, пометка редактора «(7) في (ك)» выброшена
  assert.equal(dropped, 1);
  assert.equal(vols.get(2).pages[0].b.length, 1);
});

test("splitHead и tocLabel", () => {
  assert.deepEqual(splitHead("باب فضائل الشيعة الآيات، النساء: ومن يطع الله"), ["باب فضائل الشيعة", "الآيات، النساء: ومن يطع الله"]);
  assert.equal(tocLabel(splitHead("16. (باب ان الشيعة هم أهل دين الله) - 8 -")[0]), "باب ان الشيعة هم أهل دين الله");
  assert.equal(tocLabel("{باب 2} * (احتجاجاته على النصارى) *"), "باب 2 — احتجاجاته على النصارى");
});

test("упрощённое письмо для поиска совпадает с foldAr из Haqq", () => {
  for (const s of ["أَمِيرُ الْمُؤْمِنِينَ عَلِيٌّ", "حديث الكساء", "فاطمة الزهراء (عليها السلام)", "إِنَّ اللَّهَ\nمَعَ الصّابِرِينَ"])
    assert.equal(foldSearch(s), foldAr(s));
  assert.equal(pageText([{ h: "باب", l: 3 }, "نص"]), "باب\nنص");
});

test("запрос: приставки, короткие слова, фраза", () => {
  assert.deepEqual(terms("مِنْ كُنْتُ مَوْلاهُ"), ["كنت", "مولاه"]);
  assert.deepEqual(terms("العلم"), ["علم"]);
  assert.ok(wordRe("علم", "").test("وبالعلم يعرف"));
  assert.ok(!wordRe("علم", "").test("يتعلم"));
  assert.ok(phraseRe("غدير خم").test("يوم بغدير خم"));
  assert.equal(phraseRe("علم"), null);
});

test("подсветка ловит слово целиком, с хамзой и огласовками", () => {
  const t = "قال: أتروي حديثَ الكساءِ؟ قلت: نعم";
  const m = marks(t, "حديث الكساء");
  assert.equal(m.length, 1);
  assert.equal(t.slice(...m[0]), "حديثَ الكساءِ");
});
