import express from 'express';
import path from 'path';
import dotenv from 'dotenv';
import { GoogleGenAI, Type } from '@google/genai';
import { createServer as createViteServer } from 'vite';
import {
  registerUser,
  authenticateUser,
  getUserByToken,
  terminateSession,
  updateUserPreferences,
  recordInteraction,
  sanitizeUser
} from './server/authService.ts';
import { computeRecommendations } from './src/lib/recommendations.ts';

dotenv.config();

const app = express();
const PORT = process.env.PORT ? parseInt(process.env.PORT, 10) : 3000;

// CORS headers for PWA validation tools, PWABuilder, and remote verification
app.use((req, res, next) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', '*');
  next();
});

// Body parser for JSON with base64 images
app.use(express.json({ limit: '15mb' }));

// Manifest endpoints for PWABuilder and browser installation
app.get(['/manifest.json', '/manifest.webmanifest'], (req, res) => {
  res.setHeader('Content-Type', 'application/manifest+json; charset=utf-8');
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.sendFile(path.join(process.cwd(), 'public', 'manifest.json'));
});

// Health endpoint
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', service: 'ApacheID Core Nexus Server', timestamp: new Date().toISOString() });
});

// Digital Asset Links for Google Play TWA Verification
app.get('/.well-known/assetlinks.json', (req, res) => {
  res.setHeader('Content-Type', 'application/json');
  res.sendFile(path.join(process.cwd(), 'public', '.well-known', 'assetlinks.json'));
});

// Authentication endpoints
app.post('/api/auth/signup', (req, res) => {
  try {
    const { email, password, name } = req.body;
    const result = registerUser(email, password, name);
    res.status(201).json({ success: true, ...result });
  } catch (err: any) {
    res.status(400).json({ success: false, error: err.message || 'Error al procesar el registro' });
  }
});

app.post('/api/auth/login', (req, res) => {
  try {
    const { email, password } = req.body;
    const result = authenticateUser(email, password);
    res.json({ success: true, ...result });
  } catch (err: any) {
    res.status(401).json({ success: false, error: err.message || 'Credenciales no válidas' });
  }
});

app.post('/api/auth/logout', (req, res) => {
  const authHeader = req.headers.authorization || '';
  terminateSession(authHeader);
  res.json({ success: true, message: 'Sesión finalizada exitosamente' });
});

app.get('/api/auth/me', (req, res) => {
  const authHeader = req.headers.authorization || '';
  const user = getUserByToken(authHeader);
  if (!user) {
    return res.status(401).json({ success: false, error: 'Sesión no válida o expirada' });
  }
  res.json({ success: true, user: sanitizeUser(user) });
});

app.post('/api/auth/preferences', (req, res) => {
  const authHeader = req.headers.authorization || '';
  const user = getUserByToken(authHeader);
  if (!user) {
    return res.status(401).json({ success: false, error: 'No autenticado' });
  }
  try {
    const updated = updateUserPreferences(user.id, req.body.preferences || {});
    res.json({ success: true, user: updated });
  } catch (err: any) {
    res.status(400).json({ success: false, error: err.message });
  }
});

app.post('/api/auth/track-interaction', (req, res) => {
  const authHeader = req.headers.authorization || '';
  const user = getUserByToken(authHeader);
  const { type, itemId } = req.body;
  let updatedUser = null;
  if (user && type) {
    updatedUser = recordInteraction(user.id, type, itemId);
  }
  const recommendations = computeRecommendations(
    updatedUser?.preferences || user?.preferences,
    updatedUser?.interactions || user?.interactions,
    { limit: 4 }
  );
  res.json({ success: true, user: updatedUser, recommendations });
});

app.get('/api/recommendations', (req, res) => {
  const authHeader = req.headers.authorization || '';
  const user = getUserByToken(authHeader);
  const limit = parseInt(req.query.limit as string) || 4;
  const type = (req.query.type as any) || 'all';
  const recommendations = computeRecommendations(
    user?.preferences,
    user?.interactions,
    { limit, type }
  );
  res.json({ success: true, recommendations });
});

// Biometrics analysis endpoint using Gemini Vision
app.post('/api/analyze-biometrics', async (req, res) => {
  try {
    const { imageBase64, mimeType = 'image/jpeg' } = req.body;

    if (!imageBase64) {
      return res.status(400).json({ error: 'No se recibieron datos de imagen para analizar.' });
    }

    const cleanBase64 = imageBase64.replace(/^data:image\/[a-zA-Z]+;base64,/, '');
    const apiKey = process.env.GEMINI_API_KEY;

    if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
      return res.status(500).json({
        error: 'El servicio de IA requiere una clave GEMINI_API_KEY configurada en el servidor.'
      });
    }

    const ai = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build'
        }
      }
    });

    const systemPrompt = `Eres el motor de visión biométrica computacional de alta precisión de ApacheID (Second Bit).
Tu objetivo es analizar la imagen provista con rigor zootécnico y morfométrico visual.

PAUTAS CRÍTICAS DE PRECISIÓN Y DISCRIMINACIÓN:
1. CLASIFICACIÓN DE SUJETO:
   - Determina con certeza si el sujeto central y visible es un animal vivo (canino, felino, equino, bovino, ovino, ave, etc.).
   - Si la imagen muestra una persona, una mano, un objeto inanimado (taza, mueble, computadora, pantalla, vehículo, pared, etc.), comida, o una superficie lisa/abstracta:
     - "is_animal": false
     - "detection_status": Describe con exactitud y respeto lo que observas en la toma (ej: "No se identificó ningún animal; la imagen muestra una persona / objeto inanimado"). Indica que para un registro biométrico válido se debe enfocar el rostro frontal de un animal o mascota.
     - "breed": "Sujeto no animal"
     - "unique_marks": []
     - "facial_geometry": { "symmetry": "No aplicable", "eye_distance": "No aplicable", "snout_profile": "No aplicable" }
     - "precision_score": 0.0
     - "visual_dna_hash": ""
   - Si la imagen SÍ muestra un animal:
     - "is_animal": true
     - "detection_status": "Firma biométrica y rasgos faciales registrados con éxito."
     - "breed": Raza o especie exacta con nombre común y taxonómico (ej: "Welsh Corgi Pembroke (Canis lupus familiaris)", "Gato Siamés Tradicional (Felis catus)"). Si es mestizo/cruza, indica "Mestizo / Cruza: [Raza dominante]" (ej: "Mestizo Canino (Cruza Border Collie x Pastor Alemán)").
     - "unique_marks": Lista de 3 a 5 marcas visuales reales identificables en ESTA foto específica (ej: patrón o manchas de pelaje, máscara periocular, color de ojos y heterocromía, inclinación auricular, manchas en la trufa o pecho).
     - "facial_geometry":
       - "symmetry": Evaluación de simetría facial con porcentaje específico y fundamento morfológico (ej: "98.4% Simetría bilateral craniofacial").
       - "eye_distance": Distancia interpupilar / interocular relativa observada (ej: "61.5 mm relativa - Disposición frontal binocular").
       - "snout_profile": Proporción y ángulo del stop y mandíbula (ej: "Mesocéfalo 36.8° - Stop moderado con trufa pigmentada").
     - "precision_score": Valor numérico entre 0.85 y 0.99 según la nitidez, iluminación y ángulo de la toma.
     - "visual_dna_hash": Hash alfanumérico hexadecimal de 16 caracteres representativo (ej: "0x8F4A2B9C7E1D3F05").
     - "coat_pattern": Patrón o tipo de manto visible (ej: "Bicolor con antifaz blanco y rojizo", "Atigrado dorado", "Sólido oscuro").
     - "rhinarium_analysis": Inspección de la trufa (humectación, pigmentación melánica, textura o marcas nasales).

2. DETERMINACIÓN DE CRUZA, MESTIZAJE Y COMPOSICIÓN DE LINAJE (% DE MEZCLA):
   - Evalúa con detalle zootécnico si el animal es de raza pura o si es un animal mestizo / criollo / cruza de múltiples razas.
   - "is_mixed_breed": true si el animal presenta características morfológicas híbridas de más de una raza (ej: perro mestizo, cruza de pastor con labrador, etc.); false si corresponde a una raza definida y estándar puro.
   - "lineage_summary": Explicación zootécnica de la mezcla fenotípica observada (ej: "Mestizo con predominio fenotípico de Border Collie en manto y ojos, combinado con estructura craneal y orejas erectas de Pastor Alemán").
   - "lineage_breakdown": Array con el desglose porcentual de razas estimadas que componen la cruza. Los porcentajes deben sumar exactamente 100:
     - Si es mestizo: Detalla 2 a 4 razas estimadas con su porcentaje de contribución fenotípica (ej: 60% Border Collie, 30% Pastor Alemán, 10% Desconocido/Criollo) e indica en "observable_traits" los rasgos visibles específicos que justifican dicho porcentaje (forma del cráneo, stop, pelaje, pigmentación, orejas).
     - Si es de raza pura: 1 solo elemento con 100% de la raza (ej: 100% Golden Retriever) indicando conformación fenotípica canónica estándar.

3. LANDMARKS FACIALES COMPUTACIONALES:
     - Coordenadas normalizadas porcentuales (0 a 100) para visualización biométrica computacional:
       - face_box: { ymin, xmin, ymax, xmax }
       - left_eye: { x, y }
       - right_eye: { x, y }
       - nose_tip: { x, y }
       - mouth_center: { x, y }
       - left_ear_tip: { x, y }
       - right_ear_tip: { x, y }`;

    const schema = {
      type: Type.OBJECT,
      properties: {
        is_animal: { type: Type.BOOLEAN, description: 'True si hay un animal en la imagen, false si es objeto, humano u otro' },
        detection_status: { type: Type.STRING, description: 'Explicación del análisis o motivo si no es un animal' },
        breed: { type: Type.STRING, description: 'Raza o especie identificada con nombre común y científico' },
        is_mixed_breed: { type: Type.BOOLEAN, description: 'True si es mestizo o cruza de razas, false si es de raza pura' },
        lineage_summary: { type: Type.STRING, description: 'Resumen zootécnico del linaje o cruza estimada' },
        lineage_breakdown: {
          type: Type.ARRAY,
          description: 'Desglose porcentual de razas de la cruza (suma 100%)',
          items: {
            type: Type.OBJECT,
            properties: {
              breed: { type: Type.STRING, description: 'Nombre de la raza identificada en la mezcla' },
              percentage: { type: Type.NUMBER, description: 'Porcentaje estimado (0 a 100)' },
              observable_traits: { type: Type.STRING, description: 'Rasgos fenotípicos visibles asociados a esta raza' }
            },
            required: ['breed', 'percentage']
          }
        },
        coat_pattern: { type: Type.STRING, description: 'Patrón de pelaje o plumaje observado' },
        rhinarium_analysis: { type: Type.STRING, description: 'Morfología e inspección de trufa/nariz' },
        unique_marks: {
          type: Type.ARRAY,
          items: { type: Type.STRING },
          description: '3 a 5 marcas visuales reales detectadas en la foto'
        },
        facial_geometry: {
          type: Type.OBJECT,
          properties: {
            symmetry: { type: Type.STRING, description: 'Simetría facial con porcentaje' },
            eye_distance: { type: Type.STRING, description: 'Distancia interocular relativa' },
            snout_profile: { type: Type.STRING, description: 'Morfología y ángulo del hocico' }
          },
          required: ['symmetry', 'eye_distance', 'snout_profile']
        },
        landmarks: {
          type: Type.OBJECT,
          properties: {
            face_box: {
              type: Type.OBJECT,
              properties: {
                ymin: { type: Type.NUMBER },
                xmin: { type: Type.NUMBER },
                ymax: { type: Type.NUMBER },
                xmax: { type: Type.NUMBER }
              },
              required: ['ymin', 'xmin', 'ymax', 'xmax']
            },
            left_eye: {
              type: Type.OBJECT,
              properties: { x: { type: Type.NUMBER }, y: { type: Type.NUMBER } },
              required: ['x', 'y']
            },
            right_eye: {
              type: Type.OBJECT,
              properties: { x: { type: Type.NUMBER }, y: { type: Type.NUMBER } },
              required: ['x', 'y']
            },
            nose_tip: {
              type: Type.OBJECT,
              properties: { x: { type: Type.NUMBER }, y: { type: Type.NUMBER } },
              required: ['x', 'y']
            },
            mouth_center: {
              type: Type.OBJECT,
              properties: { x: { type: Type.NUMBER }, y: { type: Type.NUMBER } }
            },
            left_ear_tip: {
              type: Type.OBJECT,
              properties: { x: { type: Type.NUMBER }, y: { type: Type.NUMBER } }
            },
            right_ear_tip: {
              type: Type.OBJECT,
              properties: { x: { type: Type.NUMBER }, y: { type: Type.NUMBER } }
            }
          },
          required: ['face_box', 'left_eye', 'right_eye', 'nose_tip']
        },
        precision_score: { type: Type.NUMBER, description: 'Puntaje de precisión entre 0.0 y 0.99' },
        visual_dna_hash: { type: Type.STRING, description: 'Hash ADN visual hexadecimal' }
      },
      required: ['is_animal', 'detection_status', 'breed', 'unique_marks', 'facial_geometry', 'precision_score']
    };

    // Try reliable models in sequence
    const candidateModels = ['gemini-flash-lite-latest', 'gemini-3-flash-preview', 'gemini-3.1-flash-lite-preview'];
    let lastError: any = null;

    for (const model of candidateModels) {
      try {
        const generatePromise = ai.models.generateContent({
          model,
          contents: [
            {
              role: 'user',
              parts: [
                { text: systemPrompt },
                {
                  inlineData: {
                    mimeType,
                    data: cleanBase64
                  }
                }
              ]
            }
          ],
          config: {
            responseMimeType: 'application/json',
            responseSchema: schema
          }
        });

        const timeoutPromise = new Promise((_, reject) =>
          setTimeout(() => reject(new Error('Tiempo de espera de inferencia agotado (14s)')), 14000)
        );

        const response: any = await Promise.race([generatePromise, timeoutPromise]);
        const text = response.text || '{}';
        const parsed = JSON.parse(text);

        if (parsed.is_animal && !parsed.visual_dna_hash) {
          parsed.visual_dna_hash = '0x' + Array.from({ length: 16 }, () => Math.floor(Math.random() * 16).toString(16)).join('').toUpperCase();
        }

        // Normalize coordinates to 0-100 percentage scale if returned in 0-1000 range
        if (parsed.landmarks) {
          const norm = (v: any) => {
            const num = Number(v);
            if (isNaN(num)) return 0;
            return num > 100 ? Math.round((num / 10) * 10) / 10 : Math.round(num * 10) / 10;
          };
          if (parsed.landmarks.face_box) {
            parsed.landmarks.face_box = {
              ymin: norm(parsed.landmarks.face_box.ymin),
              xmin: norm(parsed.landmarks.face_box.xmin),
              ymax: norm(parsed.landmarks.face_box.ymax),
              xmax: norm(parsed.landmarks.face_box.xmax)
            };
          }
          if (parsed.landmarks.left_eye) {
            parsed.landmarks.left_eye = { x: norm(parsed.landmarks.left_eye.x), y: norm(parsed.landmarks.left_eye.y) };
          }
          if (parsed.landmarks.right_eye) {
            parsed.landmarks.right_eye = { x: norm(parsed.landmarks.right_eye.x), y: norm(parsed.landmarks.right_eye.y) };
          }
          if (parsed.landmarks.nose_tip) {
            parsed.landmarks.nose_tip = { x: norm(parsed.landmarks.nose_tip.x), y: norm(parsed.landmarks.nose_tip.y) };
          }
          if (parsed.landmarks.mouth_center) {
            parsed.landmarks.mouth_center = { x: norm(parsed.landmarks.mouth_center.x), y: norm(parsed.landmarks.mouth_center.y) };
          }
          if (parsed.landmarks.left_ear_tip) {
            parsed.landmarks.left_ear_tip = { x: norm(parsed.landmarks.left_ear_tip.x), y: norm(parsed.landmarks.left_ear_tip.y) };
          }
          if (parsed.landmarks.right_ear_tip) {
            parsed.landmarks.right_ear_tip = { x: norm(parsed.landmarks.right_ear_tip.x), y: norm(parsed.landmarks.right_ear_tip.y) };
          }
        }

        // Normalize lineage breakdown percentages
        if (parsed.is_animal) {
          if (!Array.isArray(parsed.lineage_breakdown) || parsed.lineage_breakdown.length === 0) {
            if (parsed.is_mixed_breed) {
              parsed.lineage_breakdown = [
                { breed: parsed.breed || 'Mestizo Dominante', percentage: 65, observable_traits: 'Rasgos fenotípicos craneales y de manto' },
                { breed: 'Cruza secundaria / Indeterminada', percentage: 35, observable_traits: 'Estructura ósea y proporciones zootécnicas' }
              ];
            } else {
              parsed.lineage_breakdown = [
                { breed: parsed.breed || 'Raza Pura Identificada', percentage: 100, observable_traits: 'Conformación fenotípica estándar de la raza' }
              ];
            }
          } else {
            // Ensure percentages are numbers and rounded
            let total = 0;
            parsed.lineage_breakdown = parsed.lineage_breakdown.map((item: any) => {
              const pct = Math.max(1, Math.min(100, Math.round(Number(item.percentage) || 0)));
              total += pct;
              return {
                breed: String(item.breed || 'Raza no especificada'),
                percentage: pct,
                observable_traits: item.observable_traits ? String(item.observable_traits) : undefined
              };
            });

            // Adjust rounding drift so it sums exactly to 100%
            if (total > 0 && total !== 100 && parsed.lineage_breakdown.length > 0) {
              const diff = 100 - total;
              parsed.lineage_breakdown[0].percentage = Math.max(1, parsed.lineage_breakdown[0].percentage + diff);
            }
          }
        }

        parsed.timestamp = new Date().toISOString();
        parsed.engine = `Nexus Gemini Vision (${model})`;
        return res.json(parsed);
      } catch (err: any) {
        console.warn(`Attempt with ${model} failed:`, err?.message || err);
        lastError = err;
      }
    }

    // If all Gemini candidate models failed
    console.error('All vision AI models failed:', lastError);
    return res.status(503).json({
      error: 'El motor de visión por IA experimenta alta demanda en este momento. Por favor intenta tomar la foto nuevamente en unos instantes.'
    });
  } catch (error: any) {
    console.error('Server error in /api/analyze-biometrics:', error);
    res.status(500).json({ error: 'Error procesando biometría en el motor Nexus: ' + (error.message || 'Error interno') });
  }
});

// Ensure 404 for unhandled API routes returns JSON, not HTML
app.all('/api/*', (req, res) => {
  res.status(404).json({ error: `Ruta API no encontrada: ${req.method} ${req.path}` });
});

// Explicit API error handler middleware
app.use((err: any, req: express.Request, res: express.Response, next: express.NextFunction) => {
  if (req.path.startsWith('/api/')) {
    console.error('API Error:', err);
    return res.status(err.status || 500).json({
      error: err.message || 'Error en el procesamiento de la solicitud API'
    });
  }
  next(err);
});

async function start() {
  const isProduction =
    process.env.NODE_ENV === 'production' ||
    (process.env.PORT !== undefined && process.env.PORT !== '3000');

  if (!isProduction) {
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: process.env.DISABLE_HMR !== 'true' ? undefined : false,
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`ApacheID Core Server running on http://0.0.0.0:${PORT} (mode: ${isProduction ? 'production' : 'development'})`);
  });
}

start();
