export default function Hero() {
  return (
    <section className="hero" data-scene="hero" id="top">
      <div className="hero-in">
        <p className="hero-ar" lang="ar">أَهْلُ الْبَيْتِ</p>
        <h1 aria-label="Ahlul al-Bayt"><span className="line" aria-hidden="true">{[..."Ahlul al-Bayt"].map((c, i) => <span className="ch" key={i}>{c === " " ? " " : c}</span>)}</span></h1>
        <div className="hero-foot">
          <p>Сокровищница знаний о семье Пророка, открытая для всех</p>
          <div className="row">
            <a className="btn full" href="#path">Идти за светом</a>
            <a className="btn" href="#day">Время намаза</a>
          </div>
        </div>
      </div>
    </section>
  );
}
