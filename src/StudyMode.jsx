import React, { useMemo, useState } from "react";

/**
 * Props:
 * - platos: array de platos (tu platos.json importado en App)
 * - onClose: función para volver al modo anterior (opcional)
 */
export default function StudyMode({ platos, onClose }) {
  const [query, setQuery] = useState("");
  const [expanded, setExpanded] = useState({}); // {platoIndex: true}
  const [sortBy, setSortBy] = useState("nombre"); // "nombre" | "ingredientes"

  const normalized = (s = "") => s.trim().toLowerCase();

  const filtered = useMemo(() => {
    const q = normalized(query);
    if (!q) return platos;
    return platos.filter((p) => {
      if (normalized(p.plato).includes(q)) return true;
      return p.ingredientes.some((ing) => normalized(ing.nombre).includes(q));
    });
  }, [platos, query]);

  const sorted = useMemo(() => {
    const copy = [...filtered];
    if (sortBy === "nombre") {
      copy.sort((a, b) => a.plato.localeCompare(b.plato));
    } else {
      copy.sort((a, b) => a.ingredientes.length - b.ingredientes.length);
    }
    return copy;
  }, [filtered, sortBy]);

  const toggle = (idx) => {
    setExpanded((e) => ({ ...e, [idx]: !e[idx] }));
  };

  const copyIngredients = async (plato) => {
    const text = plato.ingredientes
      .map((i) => `${i.nombre} — ${i.cantidad} ${i.unidad || ""}`.trim())
      .join("\n");
    try {
      await navigator.clipboard.writeText(text);
      alert("Ingredientes copiados al portapapeles.");
    } catch {
      alert("No se pudo copiar. Usa Ctrl+C para copiar manualmente.");
    }
  };

  return (
    <div style={{ maxWidth: 1000, margin: "18px auto", fontFamily: "Arial, sans-serif" }}>
      <div style={{ display: "flex", gap: 8, alignItems: "center", marginBottom: 12 }}>
        <input
          aria-label="Buscar platos o ingredientes"
          placeholder="Buscar plato o ingrediente..."
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          style={{ flex: 1, padding: "8px 10px", borderRadius: 6, border: "1px solid #ccc" }}
        />
        <select value={sortBy} onChange={(e) => setSortBy(e.target.value)} style={{ padding: 8, borderRadius: 6 }}>
          <option value="nombre">Ordenar por nombre</option>
          <option value="ingredientes">Ordenar por cantidad de ingredientes</option>
        </select>
        {onClose && (
          <button onClick={onClose} style={{ marginLeft: 8, padding: "8px 10px" }}>
            Volver
          </button>
        )}
      </div>

      <div style={{ display: "grid", gap: 10 }}>
        {sorted.map((plato, idx) => (
          <div key={idx} style={{ border: "1px solid #e6e6e6", borderRadius: 8, padding: 12 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <div>
                <strong style={{ fontSize: 16 }}>{plato.plato}</strong>
                <div style={{ fontSize: 12, color: "#666" }}>
                  {plato.ingredientes.length} {plato.ingredientes.length === 1 ? "ingrediente" : "ingredientes"}
                </div>
              </div>

              <div style={{ display: "flex", gap: 8 }}>
                <button onClick={() => toggle(idx)} style={{ padding: "6px 10px" }}>
                  {expanded[idx] ? "Ocultar" : "Ver ingredientes"}
                </button>
                <button onClick={() => copyIngredients(plato)} style={{ padding: "6px 10px" }}>
                  Copiar ingredientes
                </button>
              </div>
            </div>

            {expanded[idx] && (
              <div style={{ marginTop: 10 }}>
                <table style={{ width: "100%", borderCollapse: "collapse" }}>
                  <thead>
                    <tr style={{ textAlign: "left", borderBottom: "1px solid #eee" }}>
                      <th style={{ padding: "6px 4px" }}>Ingrediente</th>
                      <th style={{ padding: "6px 4px" }}>Cantidad</th>
                      <th style={{ padding: "6px 4px" }}>Unidad</th>
                    </tr>
                  </thead>
                  <tbody>
                    {plato.ingredientes.map((ing, i) => (
                      <tr key={i} style={{ borderBottom: "1px dashed #f0f0f0" }}>
                        <td style={{ padding: "6px 4px", textTransform: "capitalize" }}>{ing.nombre}</td>
                        <td style={{ padding: "6px 4px" }}>{String(ing.cantidad)}</td>
                        <td style={{ padding: "6px 4px" }}>{ing.unidad || "-"}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        ))}

        {sorted.length === 0 && (
          <div style={{ padding: 12, color: "#666" }}>No se encontraron platos que coincidan con la búsqueda.</div>
        )}
      </div>
    </div>
  );
}