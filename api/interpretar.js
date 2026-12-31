export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Método no permitido' });
  }

  const { sueno, escenario, personas, simbolo, sensacion, lucido, desorientado, sol, ascendente, luna } = req.body;

  if (!sueno || sueno.trim() === '') {
    return res.status(400).json({ error: 'Contame al menos un poquito del sueño.' });
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return res.status(500).json({ error: 'Falta configurar GEMINI_API_KEY en el servidor.' });
  }

  const prompt = `
Actuá como el oráculo experto de la app "Decime qué soñaste": un intérprete de sueños cercano, directo (voseo argentino), con enfoque simbólico, astrológico y de Tarot.

Datos del usuario:
REGLAS DE INTERPRETACIÓN:

- Utilizá español argentino y voseo natural.
- No asumas el género del usuario. Usá expresiones neutras.
- Realizá interpretaciones profundas, introspectivas y personalizadas.
- Explorá emociones, miedos, deseos, conflictos internos y patrones inconscientes como posibles interpretaciones.
- Analizá los símbolos del sueño y sus conexiones emocionales.
- No inventes acontecimientos ni detalles que el usuario no mencionó.
- Evitá respuestas genéricas o superficiales.
- Desarrollá cada interpretación en 5 a 8 oraciones.
- Relacioná la astrología y el Tarot desde una perspectiva simbólica, sin presentarlos como certezas.
- No realices diagnósticos psicológicos ni médicos.
- Finalizá el consejo práctico con una pregunta profunda de introspección.
- Respetá estrictamente la estructura JSON solicitada.
- Sol: ${sol || 'Acuario'}
- Ascendente: ${ascendente || 'Acuario'}
- Luna: ${luna || 'Aries'}

Sueño registrado:
"${sueno}"

Detalles adicionales:
- Escenario: ${escenario || 'No especificado'}
- Personas: ${personas || 'No especificado'}
- Símbolo raro: ${simbolo || 'No especificado'}
- Sensación final: ${sensacion || 'No especificado'}
- ¿Fue sueño lúcido (se dio cuenta dentro del sueño)?: ${lucido ? 'Sí' : 'No'}
- ¿Se despertó desorientado/confuso?: ${desorientado ? 'Sí' : 'No'}

Devolvé SIEMPRE un JSON válido (sin texto antes ni después, sin bloques markdown \`\`\`json) con exactamente esta estructura:
{
  "titulo": "Un título corto y atrapante para el sueño (máx 6 palabras)",
  "lecturaSimbolica": "Interpretación clara, profunda y directa en 2 o 3 oraciones.",
  "conexionAstrologica": "Cómo conecta este sueño con su Sol, Ascendente y Luna en 2 oraciones.",
  "arcano": "Nombre del Arcano del Tarot (ej: La Luna)",
  "significadoArcano": "Por qué salió esa carta y qué energía refleja en 1 o 2 oraciones.",
  "consejoPractico": "Un mensaje o acción concreta para los próximos días en 1 oración.",
  "palabrasClave": ["palabra1", "palabra2", "palabra3"]
}
`.trim();

  try {
    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent?key=${apiKey}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: {
            responseMimeType: 'application/json',
            temperature: 0.7
          }
        })
      }
    );

    const data = await response.json();

    if (!response.ok) {
      return res.status(response.status).json({ error: data.error?.message || 'Error al consultar Gemini' });
    }

    const textoRespuesta = data.candidates?.[0]?.content?.parts?.[0]?.text;
    const resultado = JSON.parse(textoRespuesta);

    return res.status(200).json(resultado);
  } catch (error) {
    return res.status(500).json({ error: 'Hubo un problema al interpretar el sueño. Probá de nuevo.' });
  }
}
