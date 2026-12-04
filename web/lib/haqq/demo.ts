import rows from "@/data/haqq-demo.json";
import { verify } from "./answer";
import type { Passage, Result } from "./types";
// Образец для локального предпросмотра. Проходит через ту же проверку цитат, что и настоящий ответ.
export function demo(question: string): Result {
  if (/халяль|харам|можно ли мне|обязан|развод/i.test(question)) return { ...verify({ status: "needs_scholar" }, []), demo: true };
  const p: Passage[] = rows.map((r, i) => ({ id: i, ref: r.ref, text_ar: r.ar, text_ru: null, grade: null, title: "Коран", category: "quran", author: null, credit: "Tanzil Project", credit_url: "https://tanzil.net" }));
  return { ...verify({ status: "answered", claims: [
    { text: "Коран призывает верующих искать помощи в терпении и молитве.", cites: [{ n: 1, quote: "ٱسْتَعِينُوا۟ بِٱلصَّبْرِ وَٱلصَّلَوٰةِ" }] },
    { text: "Дважды в этих отрывках сказано, что Аллах — с терпеливыми.", cites: [{ n: 1, quote: "إِنَّ ٱللَّهَ مَعَ ٱلصَّٰبِرِينَ" }, { n: 3, quote: "إِنَّ ٱللَّهَ مَعَ ٱلصَّٰبِرِينَ" }] },
    { text: "Терпеливым обещана награда без счёта.", cites: [{ n: 4, quote: "يُوَفَّى ٱلصَّٰبِرُونَ أَجْرَهُم بِغَيْرِ حِسَابٍۢ" }] },
    { text: "Терпение названо и общим делом: верующие заповедуют его друг другу вместе с истиной.", cites: [{ n: 5, quote: "وَتَوَاصَوْا۟ بِٱلْحَقِّ وَتَوَاصَوْا۟ بِٱلصَّبْرِ" }] },
  ] }, p), demo: true };
}
