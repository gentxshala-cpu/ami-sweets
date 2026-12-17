import { useEffect, useMemo, useState } from "react";
import { createRoot } from "react-dom/client";
import { ObjectStage } from "../parts/ObjectStage";
import { TurnDial } from "../parts/TurnDial";
import { TearTicket } from "../parts/TearTicket";
import { makeCake, type Kind } from "./cake";

// Prices come from Ami's own Instagram posts. No price seen for the carrot cake, so none is shown.
const cakes: { kind: Kind; name: string; price?: number }[] = [
  { kind: "monaco", name: "Monaco", price: 18 },
  { kind: "rafaello", name: "Rafaello", price: 20 },
  { kind: "karrota", name: "Karrota" },
];
const dark = { color: "#000", opacity: 0.45 };
const euro = (n: number) => n.toFixed(2).replace(".", ",") + " €";

function App() {
  const [n, setN] = useState(8), [pick, setPick] = useState(0), [torn, setTorn] = useState(false), [copied, setCopied] = useState("");
  const c = cakes[pick], cake = useMemo(makeCake, []);
  useEffect(() => cake.cut(n, c.kind), [n, c]);
  const change = (fn: () => void) => { setTorn(false); setCopied(""); fn(); };
  const text = `Përshëndetje Ami! Du një tortë ${c.name}, t'preme n'${n} copa.`;
  const copy = () => navigator.clipboard.writeText(text).then(() => setCopied("U kopju."), () => setCopied("S'u kopju. Shtype tekstin gjatë."));
  return (
    <main>
      <div className="hero"><section className="shop">
        <img className="logo" src="%LOGOW%" alt="Ami Sweets" />
        <div className="ask">
          <h1>Sa veta jeni?</h1>
          <p>Rrotullo numrin, na e presim tortën. Askush pa copë.</p>
        </div>
        <ObjectStage object={cake} className="stage" reach={3.1} lookAt={1.05} shadow={dark}
          label={`Torta ${c.name}, e preme n'${n} copa`}
          fallback={<img src="%CAKE%" alt="Tortë me karrota prej Ami Sweets" />} />
        <div className="dial"><TurnDial value={n} min={4} max={16} onChange={v => change(() => setN(v))} label="Sa veta jeni" unit="veta" step={22} /></div>
        <fieldset>
          <legend>Cila tortë?</legend>
          {cakes.map((x, i) => (
            <label key={x.kind}>
              <input type="radio" name="torta" id={`torta-${x.kind}`} checked={i === pick} onChange={() => change(() => setPick(i))} />
              <svg viewBox="367 1 70 66" aria-hidden="true"><path d="M390 7.2C395 6.5 399 9.6 404 10C411 10.7 416.500 4.900 423.700 10.400C425.800 12 427.400 14.200 428.200 16.700C433 31 425 45.700 413 53.700C410 55.900 405.700 58.700 401.600 58.900C393 59.400 382.500 47.700 378.500 41.300C371 29 373 9.600 390 7.200Z" /></svg>
              {x.name}
            </label>
          ))}
        </fieldset>
        <aside>
          <TearTicket torn={torn} onTear={() => setTorn(true)} action="Tërhiqe e porosit"
            done={<>
              <p>Edhe pak. Thirre Amin e thuja:</p>
              <p className="say">{text}</p>
              <a className="call" href="tel:+38344991321">044 991 321</a>
              <button className="link" onClick={copy}>Kopjo tekstin</button>
              <span aria-live="polite">{copied}</span>
            </>}>
            <h2>Porosia</h2>
            <dl>
              <dt>Torta</dt><dd>{c.name}</dd>
              <dt>Copa</dt><dd>{n}</dd>
              {c.price ? <><dt>Secilit i bjen</dt><dd>{euro(c.price / n)}</dd></> : <><dt>Çmimi</dt><dd>pyet n'telefon</dd></>}
            </dl>
            {c.price && <b className="price">{c.price}€</b>}
          </TearTicket>
        </aside>
        <p className="hint">Rrotulloje tortën ose zgjedhe copën tënde.</p>
      </section></div>
      <section className="sunday">
        <img src="%CAKE%" alt="Torta me karrota prej Ami Sweets, me krem t'bardhë e thërrime t'arta" />
        <div>
          <h2>E diela pa tortë? S'bën, jo.</h2>
          <p>Torta, ëmbëlsira e kafe, prej 7 t'mëngjesit deri n'11 t'natës. Krejt i bëjmë vetë, n'furrën tonë.</p>
          <a className="call" href="tel:+38344991321">044 991 321</a>
        </div>
      </section>
      <footer>
        <img src="%LOGOW%" alt="Ami Sweets" />
        <p>Rr. Ismail Dumoshi, Prishtinë<br />Çdo ditë 07:00 – 23:00</p>
        <p><a href="https://www.instagram.com/amisweets_coffee">@amisweets_coffee</a><br />Propozim dizajni, jo faqja zyrtare.</p>
      </footer>
    </main>
  );
}
createRoot(document.getElementById("app")!).render(<App />);
