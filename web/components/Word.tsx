export default function Word() {
  return (
    <section className="word" data-scene="word" aria-label="Аят очищения">
      <p className="word-ar" lang="ar">
        {"إِنَّمَا يُرِيدُ اللَّهُ لِيُذْهِبَ عَنْكُمُ الرِّجْسَ أَهْلَ الْبَيْتِ وَيُطَهِّرَكُمْ تَطْهِيرًا".split(" ").map((w, i) => <span key={i} className="w">{w} </span>)}
      </p>
      <p className="word-ru">Воистину, Аллах хочет удалить от вас скверну, о семья Пророка, и очистить вас полным очищением</p>
      <p className="word-ref">Коран, 33:33</p>
    </section>
  );
}
