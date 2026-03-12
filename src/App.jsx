import React, { useEffect, useState } from "react";
import platos from "./data/platos.json";
import StudyMode from "./StudyMode";

function normalizeText(s = "") {
  return s.trim().toLowerCase();
}

export default function App() {
  const [modo, setModo] = useState("ingredientes"); // "ingredientes" | "gramajes"
  const [indicePlato, setIndicePlato] = useState(0);

  // Puntaje: aciertos y revisados
  const [aciertos, setAciertos] = useState(() => {
    const saved = sessionStorage.getItem("fs_aciertos");
    return saved ? Number(saved) : 0;
  });
  const [revisados, setRevisados] = useState(() => {
    const saved = sessionStorage.getItem("fs_revisados");
    return saved ? Number(saved) : 0;
  });

  const [feedback, setFeedback] = useState("");
  const [preguntaGramaje, setPreguntaGramaje] = useState(null);

  // NUEVO: clave para forzar reset en componentes hijos
  const [resetKey, setResetKey] = useState(0);


  const plato = platos[indicePlato];

  useEffect(() => {
    sessionStorage.setItem("fs_aciertos", aciertos);
    sessionStorage.setItem("fs_revisados", revisados);
  }, [aciertos, revisados]);

  const siguientePlato = () => {
    setIndicePlato((i) => (i + 1) % platos.length);
    setFeedback("");
    setPreguntaGramaje(null);
  };

  return (
    <div style={{ maxWidth: 900, margin: "24px auto", fontFamily: "Arial, sans-serif" }}>
      <h1>Cuestionario Fuente Suiza</h1>

      <div style={{ marginBottom: 12 }}>
        <strong>Modo:</strong>{" "}
        <button onClick={() => { setModo("estudio"); setFeedback(""); }}>
        Modo Estudio
        </button>
        <button onClick={() => { setModo("ingredientes"); setFeedback(""); setPreguntaGramaje(null); }}>
          Ingredientes
        </button>{" "}
        <button onClick={() => { setModo("gramajes"); setFeedback(""); setPreguntaGramaje(null); }}>
          Gramajes
        </button>
      </div>

      <div style={{ border: "1px solid #ddd", padding: 16, borderRadius: 8 }}>
        <h2>{plato.plato}</h2>
        

        {modo === "estudio" ? (
  <StudyMode platos={platos} onClose={() => setModo("ingredientes")} />
) : (
  <>
    {modo === "ingredientes" ? (
      <QuestionIngredientes
        plato={plato}
        resetKey={resetKey}
        onResult={(correctCount, total, firstTime) => {
          setFeedback(`Has acertado ${correctCount} de ${total}`);
          if (firstTime) {
            setAciertos((a) => a + correctCount);
            setRevisados((r) => r + total);
          }
        }}
      />
    ) : (
      <QuestionGramaje
        plato={plato}
        resetKey={resetKey}
        preguntaActual={preguntaGramaje}
        onPickPregunta={(ing) => setPreguntaGramaje(ing)}
        onResult={(ok, firstTime) => {
          setFeedback(ok ? "✅ Correcto" : "❌ Incorrecto");
          if (firstTime) {
            setRevisados((r) => r + 1);
            if (ok) setAciertos((a) => a + 1);
          }
        }}
      />
    )}
  </>
)}

        <div style={{ marginTop: 12 }}>
          <button onClick={siguientePlato}>Siguiente plato</button>
        </div>

        <div style={{ marginTop: 12 }}>
          <strong>Puntaje:</strong> {aciertos} aciertos de {revisados}
        </div>

        {feedback && (
          <div style={{ marginTop: 8, padding: 8, background: "#201e1eff", borderRadius: 6 }}>
            {feedback}
          </div>
        )}
      </div>
    </div>
  );
}

/* ---------------------------
   QuestionIngredientes
   - Limita la selección al número exacto de ingredientes del plato
   - Bloquea cambios después de verificar
   - Devuelve (correctCount, total, firstTime)
   --------------------------- */
function QuestionIngredientes({ plato, onResult }) {
  const [seleccion, setSeleccion] = useState([]);
  const [opciones, setOpciones] = useState([]);
  const [answered, setAnswered] = useState(false);
  const [hint, setHint] = useState("");

  useEffect(() => {
    const reales = plato.ingredientes.map((i) => normalizeText(i.nombre));
    const distractores = [];
    for (const p of platos) {
      if (p.plato === plato.plato) continue;
      for (const ing of p.ingredientes) {
        const n = normalizeText(ing.nombre);
        if (!reales.includes(n) && !distractores.includes(n)) distractores.push(n);
        if (distractores.length >= 4) break;
      }
      if (distractores.length >= 4) break;
    }
    const mezcla = [...reales, ...distractores.slice(0, 4)]
      .map((s) => ({ label: s, key: s }))
      .sort(() => Math.random() - 0.5);
    setOpciones(mezcla);
    setSeleccion([]);
    setAnswered(false);
    setHint("");
  }, [plato]);

  const totalIngredientes = plato.ingredientes.length;

  const toggle = (key) => {
    if (answered) return;
    const already = seleccion.includes(key);
    if (!already && seleccion.length >= totalIngredientes) {
      // impedir seleccionar más del límite y mostrar ayuda breve
      setHint(`Este plato contiene ${totalIngredientes} ${totalIngredientes === 1 ? "ingrediente" : "ingredientes"}.`);
      return;
    }
    setHint("");
    setSeleccion((prev) => (already ? prev.filter((k) => k !== key) : [...prev, key]));
  };

  const verificar = () => {
    if (answered) return;
    const reales = plato.ingredientes.map((i) => normalizeText(i.nombre));
    const correctos = seleccion.filter((s) => reales.includes(s)).length;
    const totalReales = reales.length;
    setAnswered(true);
    onResult(correctos, totalReales, true);
  };

  const ayudaTexto = `Marca los ingredientes que lleva este plato — contiene ${totalIngredientes} ${totalIngredientes === 1 ? "ingrediente" : "ingredientes"}.`;

  return (
    <div>
      <p style={{ marginBottom: 8 }}><strong>{ayudaTexto}</strong></p>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
        {opciones.map((o) => (
          <label
            key={o.key}
            style={{
              border: "1px solid #eee",
              padding: 8,
              borderRadius: 6,
              opacity: answered ? 0.8 : 1,
              display: "flex",
              alignItems: "center",
              gap: 8
            }}
          >
            <input
              type="checkbox"
              checked={seleccion.includes(o.key)}
              onChange={() => toggle(o.key)}
              disabled={answered}
            />
            <span style={{ textTransform: "capitalize" }}>{o.label}</span>
          </label>
        ))}
      </div>

      {hint && <div style={{ color: "#b33", marginTop: 8 }}>{hint}</div>}

      <div style={{ marginTop: 8 }}>
        <button onClick={verificar} disabled={answered}>Verificar ingredientes</button>
      </div>
    </div>
  );
}

/* ---------------------------
   QuestionGramaje
   - Igualdad exacta numérica para cantidades numéricas
   - Respuesta esperada visible solo después de verificar
   - Evita sumar puntaje más de una vez por la misma pregunta
   --------------------------- */
function QuestionGramaje({ plato, preguntaActual, onPickPregunta, onResult }) {
  const [selectedIng, setSelectedIng] = useState(preguntaActual || null);
  const [valor, setValor] = useState("");
  const [showAnswer, setShowAnswer] = useState(false);
  const [answered, setAnswered] = useState(false);

  useEffect(() => {
    setSelectedIng(preguntaActual || null);
    setValor("");
    setShowAnswer(false);
    setAnswered(false);
  }, [plato, preguntaActual]);

  const pickRandom = () => {
    const ing = plato.ingredientes[Math.floor(Math.random() * plato.ingredientes.length)];
    setSelectedIng(ing);
    onPickPregunta && onPickPregunta(ing);
    setValor("");
    setShowAnswer(false);
    setAnswered(false);
  };

  const verificar = () => {
    if (!selectedIng) {
      alert("Selecciona o genera una pregunta (ingrediente).");
      return;
    }
    if (answered) {
      setShowAnswer(true);
      onResult(false, false);
      return;
    }

    const esperadoRaw = selectedIng.cantidad;
    const esperadoNum = Number(esperadoRaw);
    const respuestaNum = Number(valor);

    let ok = false;
    if (!Number.isNaN(esperadoNum)) {
      ok = !Number.isNaN(respuestaNum) && respuestaNum === esperadoNum;
    } else {
      ok = normalizeText(String(esperadoRaw)) === normalizeText(valor);
    }

    setAnswered(true);
    setShowAnswer(true);
    onResult(ok, true);
  };

  return (
    <div>
      <p><strong>Pregunta de gramaje</strong></p>

      <div style={{ marginBottom: 8 }}>
        <label>
          <strong>Elige ingrediente:</strong>{" "}
          <select
            value={selectedIng ? selectedIng.nombre : ""}
            onChange={(e) => {
              const ing = plato.ingredientes.find((i) => i.nombre === e.target.value);
              setSelectedIng(ing);
              onPickPregunta && onPickPregunta(ing);
              setValor("");
              setShowAnswer(false);
              setAnswered(false);
            }}
          >
            <option value="">-- seleccionar --</option>
            {plato.ingredientes.map((ing, idx) => (
              <option key={idx} value={ing.nombre}>
                {ing.nombre}
              </option>
            ))}
          </select>
          {" "}
          <button onClick={pickRandom}>Generar aleatorio</button>
        </label>
      </div>

      {selectedIng && (
        <div style={{ marginBottom: 8 }}>
          <div>
            <strong>¿Cuánto lleva de {selectedIng.nombre}?</strong>
          </div>
          <input
            type="text"
            placeholder={`Escribe la cantidad`}
            value={valor}
            onChange={(e) => setValor(e.target.value)}
            style={{ marginTop: 6 }}
            disabled={answered}
          />
          <div style={{ marginTop: 8 }}>
            <button onClick={verificar} disabled={answered && showAnswer}>Verificar gramaje</button>
          </div>

          {showAnswer && (
            <div style={{ marginTop: 8, color: "#666" }}>
              <small>Respuesta esperada: {String(selectedIng.cantidad)} {selectedIng.unidad}</small>
            </div>
          )}
        </div>
      )}
    </div>
  );
}