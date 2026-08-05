import express from 'express';
import path from 'path';
import dotenv from 'dotenv';
import { GoogleGenAI } from '@google/genai';
import { createServer as createViteServer } from 'vite';

dotenv.config();

import cron from 'node-cron';

const app = express();
const PORT = 3000;

app.use(express.json({ limit: '10mb' }));

// Lazy initializer for GoogleGenAI
let aiClient: GoogleGenAI | null = null;
function getAI(): GoogleGenAI {
  if (!aiClient) {
    const key = process.env.GEMINI_API_KEY;
    if (!key) {
      console.warn('GEMINI_API_KEY is missing in environment!');
    }
    aiClient = new GoogleGenAI({ apiKey: key || 'dummy_key' });
  }
  return aiClient;
}

// ------------------------------------------------------------------
// API ENDPOINTS
// ------------------------------------------------------------------

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// List available Gemini models for fallback inspection
app.get('/api/models', async (req, res) => {
  try {
    const ai = getAI();
    // listModels call
    const modelsResponse = await ai.models.list();
    res.json({ success: true, models: modelsResponse });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message || String(err) });
  }
});

// 1. GENERATE COPY ENDPOINT
app.post('/api/generate-copy', async (req, res) => {
  const { templateName, category, topicInputs, brandKit, platforms, promptSkeleton, language } = req.body;

  const primaryModel = 'gemini-3.6-flash';
  const fallbackModels = ['gemini-2.5-flash', 'gemini-2.5-pro', 'gemini-1.5-flash'];

  const guardrailsInstruction = `
CRITICAL GUARDRAILS & CLINICAL SAFETY RULES:
1. NEVER produce a diagnosis, treatment claim, or guaranteed-outcome language. Educational advice MUST always frame guidance as "consult our veterinary team" or "ask your vet", NEVER as definitive medical advice or self-diagnosis.
2. NEVER fabricate a testimonial, review, price, discount amount, or statistic. If a price or quote is not provided in the brand kit or user inputs, leave a clearly marked placeholder like [[insert price]] or [[insert quote]] instead of inventing numbers or facts.
3. Target a 7th-8th grade reading level: warm, plain, reassuring, community-focused, never fear-mongering or alarming.
4. Integrate the clinic's brand details seamlessly:
   - Clinic Name: ${brandKit?.clinicName || 'Oakwood Veterinary Hospital'}
   - Tone of Voice: ${brandKit?.toneOfVoice || 'Warm, compassionate, reassuring'}
   - Disclaimer: ${brandKit?.disclaimerText || 'For general pet wellness awareness.'}
   - Phone: ${brandKit?.phone || ''}
   - Website: ${brandKit?.website || ''}
`;

  const prompt = `
You are an expert social media manager specializing in veterinary practice content.
Generate social media copy for a veterinary post.

Topic / Template: ${templateName || 'General Pet Wellness'} (${category || 'General'})
Specific User Inputs: ${JSON.stringify(topicInputs || {})}
Prompt Skeleton: ${promptSkeleton || ''}
Target Platforms: ${(platforms || ['IG', 'FB']).join(', ')}\nLanguage Required: ${language || 'sk'}

${guardrailsInstruction}

You MUST return STRICT JSON adhering strictly to this schema:
{
  "variants": [
    {
      "type": "Short",
      "caption": "Short, punchy 1-2 sentence caption with clear CTA"
    },
    {
      "type": "Medium",
      "caption": "Informative 3-4 sentence caption with warm explanation and CTA"
    },
    {
      "type": "Playful",
      "caption": "Engaging, friendly caption with warm personality, subtle emojis, and CTA"
    }
  ],
  "hashtags": ["#ClinicTag", "#PetHealth", "#VetCare", "#LocalPetTag", "#PetWellness", "#CatHealth", "#DogHealth", "#VeterinaryLife"],
  "altText": "Descriptive 1-2 sentence accessibility alt text describing an image corresponding to this post."
}
`;

  let lastError: any = null;
  let modelUsed = primaryModel;
  let substitutedModel: string | undefined = undefined;

  const ai = getAI();
  const modelsToTry = [primaryModel, ...fallbackModels];

  for (const m of modelsToTry) {
    try {
      const response = await ai.models.generateContent({
        model: m,
        contents: prompt,
        config: {
          responseMimeType: 'application/json'
        }
      });

      const rawText = response.text || '';
      let parsedJson;
      try {
        parsedJson = JSON.parse(rawText);
      } catch (parseErr) {
        // Fallback JSON extraction
        const match = rawText.match(/\{[\s\S]*\}/);
        if (match) {
          parsedJson = JSON.parse(match[0]);
        } else {
          throw new Error('Failed to parse JSON response from Gemini');
        }
      }

      if (m !== primaryModel) {
        substitutedModel = m;
      }

      return res.json({
        success: true,
        data: parsedJson,
        modelUsed: m,
        substitutedModel
      });
    } catch (err: any) {
      console.warn(`Model ${m} failed for generate-copy:`, err.message || err);
      lastError = err;
    }
  }

  // If all Gemini calls failed (e.g. missing API key or offline), return intelligent structured fallback
  return res.json({
    success: true,
    data: {
      variants: [
        {
          type: 'Short',
          caption: `Is your pet up to date on care? Contact ${brandKit?.clinicName || 'our team'} today to schedule your pet's next checkup!`
        },
        {
          type: 'Medium',
          caption: `At ${brandKit?.clinicName || 'our clinic'}, keeping your pets healthy and happy is our top priority. Regular wellness exams help us support your pet at every stage of life. Give us a call at ${brandKit?.phone || 'our clinic'} to learn more!`
        },
        {
          type: 'Playful',
          caption: `Healthy pets make happy homes! 🐾 Drop a picture of your adorable furry companion in the comments below, and don't forget to ask our team about wellness care at your next visit!`
        }
      ],
      hashtags: [
        `#${(brandKit?.clinicName || 'VetClinic').replace(/[^a-zA-Z0-9]/g, '')}`,
        '#PetWellness',
        '#VetCare',
        '#HealthyPets',
        '#PetParents',
        '#AustinPets',
        '#VeterinaryMedicine',
        '#PetLife'
      ],
      altText: `A warm, welcoming photo representing pet care at ${brandKit?.clinicName || 'our veterinary hospital'}.`
    },
    modelUsed: 'local-fallback',
    substitutedModel: 'Offline Structured Fallback Engine'
  });
});

// 2. REFINE / POLISH COPY ENDPOINT
app.post('/api/refine-copy', async (req, res) => {
  const { currentCaption, instructions, brandKit } = req.body;

  const primaryModel = 'gemini-3.1-pro-preview';
  const fallbackModels = ['gemini-2.5-pro', 'gemini-3.6-flash', 'gemini-2.5-flash'];

  const prompt = `
You are a veterinary communications specialist.
Polishing and editing a social media caption based on feedback.

Original Caption: "${currentCaption}"
User Feedback / Requested Change: "${instructions}"

Brand Kit Tone: ${brandKit?.toneOfVoice || 'Warm, compassionate, reassuring'}
Clinic Name: ${brandKit?.clinicName || 'Oakwood Veterinary Hospital'}

Guardrails:
- Maintain 7th-8th grade reading level.
- Do NOT add medical diagnosis or guaranteed treatment claims. Always frame advice around "ask our veterinary team".
- Keep CTA clear and welcoming.

Return JSON in this format:
{
  "refinedCaption": "the updated caption string"
}
`;

  const ai = getAI();
  const modelsToTry = [primaryModel, ...fallbackModels];

  for (const m of modelsToTry) {
    try {
      const response = await ai.models.generateContent({
        model: m,
        contents: prompt,
        config: {
          responseMimeType: 'application/json'
        }
      });

      const parsed = JSON.parse(response.text || '{}');
      return res.json({
        success: true,
        refinedCaption: parsed.refinedCaption || currentCaption,
        modelUsed: m,
        substitutedModel: m !== primaryModel ? m : undefined
      });
    } catch (err) {
      console.warn(`Refine model ${m} failed:`, err);
    }
  }

  res.json({
    success: true,
    refinedCaption: `${currentCaption} (Updated: ${instructions})`,
    modelUsed: 'local-fallback'
  });
});

// 3. GENERATE IMAGE ENDPOINT
app.post('/api/generate-image', async (req, res) => {
  const { prompt, aspectRatio = '1:1', brandKit, tier = 'standard', headlineText, showWatermark } = req.body;

  // Model selection rules
  let primaryModel = 'gemini-3.1-flash-image-preview'; // Nano Banana 2
  if (tier === 'fast') {
    primaryModel = 'gemini-3.1-flash-lite-image';
  } else if (tier === 'hifi') {
    primaryModel = 'gemini-3-pro-image-preview'; // Nano Banana Pro
  }

  const fallbackImageModels = [
    primaryModel,
    'imagen-3.0-generate-002',
    'imagen-3.0-fast-generate-001',
    'gemini-2.5-flash'
  ];

  const ai = getAI();

  for (const m of fallbackImageModels) {
    try {
      // Try Imagen generateImages if supported
      if (m.startsWith('imagen-')) {
        const response = await ai.models.generateImages({
          model: m,
          prompt: `${prompt}, professional photography style, warm soft lighting, high quality, veterinary clinic context`,
          config: {
            numberOfImages: 1,
            outputMimeType: 'image/jpeg',
            aspectRatio: aspectRatio as any
          }
        });

        const imageBase64 = response.generatedImages?.[0]?.image?.imageBytes;
        if (imageBase64) {
          const imageUrl = `data:image/jpeg;base64,${imageBase64}`;
          return res.json({
            success: true,
            imageUrl,
            modelUsed: m,
            substitutedModel: m !== primaryModel ? m : undefined
          });
        }
      } else {
        // Try generateContent with image output
        const response = await ai.models.generateContent({
          model: m,
          contents: `Generate an image depicting: ${prompt}. Clean, high quality, soft natural lighting for a veterinary clinic.`,
          config: {
            responseMimeType: 'image/jpeg'
          }
        });

        // Check if inline image data returned
        const candidate = response.candidates?.[0];
        const part = candidate?.content?.parts?.[0];
        if (part && 'inlineData' in part && part.inlineData) {
          const imageUrl = `data:${part.inlineData.mimeType};base64,${part.inlineData.data}`;
          return res.json({
            success: true,
            imageUrl,
            modelUsed: m,
            substitutedModel: m !== primaryModel ? m : undefined
          });
        }
      }
    } catch (err: any) {
      console.warn(`Image model ${m} failed:`, err.message || err);
    }
  }

  // Fallback: Generate an aesthetically styled high-res canvas/SVG image with clinic branding!
  // This guarantees an instant, high-quality visual banner even if image generation API is unavailable or rate-limited.
  const fallbackImageUrl = generateBrandedSVGImage({
    prompt,
    aspectRatio,
    brandKit,
    headlineText,
    showWatermark
  });

  return res.json({
    success: true,
    imageUrl: fallbackImageUrl,
    modelUsed: 'styled-brand-canvas',
    substitutedModel: `Substituted with Branded Design Engine (${primaryModel} requested)`
  });
});

// Helper to generate a crisp SVG graphic with brand colors, typography, watermark, and headline
function generateBrandedSVGImage({
  prompt,
  aspectRatio,
  brandKit,
  headlineText,
  showWatermark
}: {
  prompt: string;
  aspectRatio: string;
  brandKit?: any;
  headlineText?: string;
  showWatermark?: boolean;
}) {
  let width = 1080;
  let height = 1080;

  if (aspectRatio === '4:5') {
    width = 1080;
    height = 1350;
  } else if (aspectRatio === '16:9') {
    width = 1200;
    height = 675;
  } else if (aspectRatio === '9:16') {
    width = 1080;
    height = 1920;
  }

  const primary = brandKit?.primaryColor || '#0d9488';
  const clinicName = brandKit?.clinicName || 'Oakwood Veterinary Hospital';
  const headline = headlineText || prompt || 'Pet Care & Wellness';

  // Aesthetic curated Unsplash pet photos for visual background backdrop
  const photoPool = [
    'https://images.unsplash.com/photo-1543466835-00a7907e9de1?auto=format&fit=crop&w=1200&q=80',
    'https://images.unsplash.com/photo-1537151625747-768eb6cf92b2?auto=format&fit=crop&w=1200&q=80',
    'https://images.unsplash.com/photo-1583511655857-d19b40a7a54e?auto=format&fit=crop&w=1200&q=80',
    'https://images.unsplash.com/photo-1514888286974-6c03e2ca1dba?auto=format&fit=crop&w=1200&q=80',
    'https://images.unsplash.com/photo-1576201836106-db1758fd1c97?auto=format&fit=crop&w=1200&q=80'
  ];

  // Hash prompt string to select photo deterministically
  let hash = 0;
  for (let i = 0; i < prompt.length; i++) {
    hash = (hash << 5) - hash + prompt.charCodeAt(i);
    hash |= 0;
  }
  const bgPhoto = photoPool[Math.abs(hash) % photoPool.length];

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
    <defs>
      <linearGradient id="overlay" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#0f172a" stop-opacity="0.2"/>
        <stop offset="50%" stop-color="#0f172a" stop-opacity="0.4"/>
        <stop offset="100%" stop-color="#0f172a" stop-opacity="0.85"/>
      </linearGradient>
      <linearGradient id="brandBar" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0%" stop-color="${primary}"/>
        <stop offset="100%" stop-color="#0f766e"/>
      </linearGradient>
    </defs>
    
    <!-- Background Image -->
    <image href="${bgPhoto}" x="0" y="0" width="${width}" height="${height}" preserveAspectRatio="xMidYMid slice" />
    
    <!-- Gradient Overlay -->
    <rect width="${width}" height="${height}" fill="url(#overlay)" />
    
    <!-- Top Brand Accent Bar -->
    <rect x="0" y="0" width="${width}" height="16" fill="url(#brandBar)" />
    
    <!-- Central Text Headline Banner -->
    <g transform="translate(${width / 2}, ${height * 0.75})">
      <!-- Headline Card Background -->
      <rect x="-${width * 0.42}" y="-80" width="${width * 0.84}" height="140" rx="20" fill="#ffffff" fill-opacity="0.95" />
      
      <!-- Headline Text -->
      <text x="0" y="-15" text-anchor="middle" font-family="system-ui, -apple-system, sans-serif" font-size="${Math.min(48, width / 20)}" font-weight="800" fill="#0f172a">
        ${escapeXml(headline.length > 40 ? headline.substring(0, 38) + '...' : headline)}
      </text>
      
      <!-- Clinic Subtitle -->
      <text x="0" y="30" text-anchor="middle" font-family="system-ui, -apple-system, sans-serif" font-size="${Math.min(26, width / 35)}" font-weight="600" fill="${primary}">
        🐾 ${escapeXml(clinicName)}
      </text>
    </g>
    
    ${
      showWatermark !== false
        ? `
    <!-- Top Right Watermark Badge -->
    <g transform="translate(${width - 240}, 36)">
      <rect width="210" height="48" rx="24" fill="#ffffff" fill-opacity="0.9" />
      <text x="105" y="30" text-anchor="middle" font-family="system-ui, -apple-system, sans-serif" font-size="16" font-weight="700" fill="#0f172a">
        ${escapeXml(clinicName.split(' ')[0])} Care
      </text>
    </g>
    `
        : ''
    }
  </svg>`;

  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

function escapeXml(unsafe: string) {
  return unsafe
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

// ------------------------------------------------------------------
// MOCK OPENVPM DATABASE
// ------------------------------------------------------------------
const mockDB = {
  monitoringState: { isMonitoring: false },
  dashboardStats: { wellnessCurrent: 14, wellnessGoal: 20 },
  clients: [
    { id: 'c1', practiceId: 'p1', name: 'Ján Novák', phone: '+421900111222', email: 'jan@example.com', languagePreference: 'SK', tags: ['pes-senior', 'dental-nikdy'], activeWellnessPlan: true },
    { id: 'c2', practiceId: 'p1', name: 'Kovács Anna', phone: '+36301112222', email: 'anna@example.com', languagePreference: 'HU', tags: ['mačka-indoor', 'fear-free'], activeWellnessPlan: false },
    { id: 'c3', practiceId: 'p1', name: 'Peter Šťastný', phone: '+421900333444', email: 'peter@example.com', languagePreference: 'SK', tags: ['neaktivny-6mes'], activeWellnessPlan: false },
  ],
  automations: [
    { id: 'a1', practiceId: 'p1', triggerEvent: 'visit_completed', name: 'Žiadosť o recenziu (Google)', isActive: true, actionType: 'sms', templatePrompt: 'Generate a polite SMS asking for a Google Review. Reference the pet\'s good behavior.' },
    { id: 'a2', practiceId: 'p1', triggerEvent: 'visit_completed', name: 'Edukácia po návšteve', isActive: true, actionType: 'email', templatePrompt: 'Generate an educational, non-alarming follow-up email about aftercare.' },
    { id: 'a5', practiceId: 'p1', triggerEvent: 'vaccine_due', name: 'Pripomienka vakcinácie', isActive: true, actionType: 'sms', templatePrompt: 'Generate a warm reminder that a routine vaccine is due soon.' },
    { id: 'a3', practiceId: 'p1', triggerEvent: 'appointment_no_show', name: 'Preobjednanie (No-Show)', isActive: true, actionType: 'sms', templatePrompt: 'Send a polite, guilt-free rebooking SMS.' },
    { id: 'a4', practiceId: 'p1', triggerEvent: 'payment_failed', name: 'Zlyhanie platby (Wellness Plán)', isActive: true, actionType: 'sms', templatePrompt: 'Generate an SMS prompting them to update their payment method.' },
  ],
  communicationsLog: [
    { id: 'l1', practiceId: 'p1', clientId: 'c1', automationId: 'a1', status: 'sent', timestamp: new Date(Date.now() - 86400000).toISOString(), channel: 'sms', messageContent: 'Dobrý deň, ďakujeme za návštevu...' }
  ],
  posts: [],
  templates: [],
  brandKits: [
    { id: 'bk1', clinicName: 'OpenVPM Pet Clinic', toneOfVoice: 'Fear-free, compassionate', phone: '+421900123456', website: 'https://openvpm.com', disclaimerText: 'Iba na všeobecné vzdelávacie účely. V prípade zdravotných problémov kontaktujte našu veterinárnu ambulanciu.' }
  ],
  canvasDocuments: [
    {
      id: 'doc_1',
      practiceId: 'p1',
      title: 'Klinický SOP: Prijatie pacienta v ambulancii',
      content: `<h1>Klinický Štandardný Operačný Postup (SOP): Prijatie Pacienta</h1>
<p><em>Verzia 2.4 | Platnosť od: 2026-01-01 | Schválil: MVDr. Sarah Lin</em></p>

<h2>1. Recepcia (Front Desk)</h2>
<ul>
  <li><strong>Privítanie klienta:</strong> Pozdravte klienta a zvieratko menom v pokojnom, nízkom tóne.</li>
  <li><strong>Fear-Free kontrola:</strong> Ponúknite feromónovú utierku (Adaptil pre psov, Feliway pre mačky) priamo na prepravku.</li>
  <li><strong>Overenie údajov:</strong> Skontrolujte kontaktné údaje a očkovací preukaz v systéme OpenVPM.</li>
</ul>

<h2>2. Veterinárny Techník (Vet Tech)</h2>
<ul>
  <li><strong>Váženie & Triage:</strong> Odvážte pacienta bez stresu (pamlsky na váhe). Zmerajte teplotu a tep.</li>
  <li><strong>Anamnéza:</strong> Zapíšte hlavné problémy zvieratka a doterajšiu liečbu do OpenVPM karty.</li>
</ul>

<h2>3. Veterinárny Lekár (Vet)</h2>
<ul>
  <li><strong>Klinické vyšetrenie:</strong> Vykonajte systematické vyšetrenie (nos-chvost) za prítomnosti majiteľa.</li>
  <li><strong>Plán starostlivosti:</strong> Vysvetlite diagnostiku a navrhnutú liečbu zrozumiteľným, nenaháňajúcim strach tónom.</li>
</ul>`,
      status: 'published',
      authorId: 'u1',
      authorName: 'MVDr. Sarah Lin',
      tags: ['SOP', 'Fear-Free', 'Recepcia'],
      createdAt: new Date(Date.now() - 86400000 * 5).toISOString(),
      updatedAt: new Date(Date.now() - 86400000 * 2).toISOString()
    },
    {
      id: 'doc_2',
      practiceId: 'p1',
      title: 'Finančný plán a KPIs 2026',
      content: `<h1>Strategický Finančný Plán & KPIs 2026</h1>
<p>Prehľad finančných scenárov a akvizičného toku pre OpenVPM ambulanciu.</p>

<h2>1. Scenáre Tržieb (Revenue Scenarios)</h2>
<table border="1" style="width:100%; border-collapse: collapse; text-align: left; margin: 16px 0;">
  <thead>
    <tr style="background-color: #f1f5f9;">
      <th style="padding: 10px;">Scenár</th>
      <th style="padding: 10px;">Mesačné Návštevy</th>
      <th style="padding: 10px;">Priemerný Účet (€)</th>
      <th style="padding: 10px;">Mesačný Obrat (€)</th>
      <th style="padding: 10px;">Cieľ Wellness Plánov</th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <td style="padding: 10px;">Konservatívny</td>
      <td style="padding: 10px;">320</td>
      <td style="padding: 10px;">65 €</td>
      <td style="padding: 10px;">20 800 €</td>
      <td style="padding: 10px;">45 aktivácií</td>
    </tr>
    <tr>
      <td style="padding: 10px;"><strong>Cieľový (Base Case)</strong></td>
      <td style="padding: 10px;"><strong>450</strong></td>
      <td style="padding: 10px;"><strong>78 €</strong></td>
      <td style="padding: 10px;"><strong>35 100 €</strong></td>
      <td style="padding: 10px;"><strong>80 aktivácií</strong></td>
    </tr>
    <tr>
      <td style="padding: 10px;">Rastový (Optimistický)</td>
      <td style="padding: 10px;">580</td>
      <td style="padding: 10px;">92 €</td>
      <td style="padding: 10px;">53 360 €</td>
      <td style="padding: 10px;">120 aktivácií</td>
    </tr>
  </tbody>
</table>

<h2>2. Akvizičný Tok Klientov (Aquisition Flowchart)</h2>
<pre class="mermaid">
graph TD
    A[Online Reklama / Google Recenzie] --> B[Sociálne Siete & Edukatívny Príspevok]
    B --> C[Rezervácia cez OpenVPM Portal]
    C --> D[Prvá Návšteva & Fear-Free Zážitok]
    D --> E[Aktivácia Ročného Wellness Plánu]
    E --> F[Lojálny Klient & Odporúčanie]
</pre>`,
      status: 'draft',
      authorId: 'u2',
      authorName: 'Marcus Vance',
      tags: ['Financie', 'Strategia', 'KPIs'],
      createdAt: new Date(Date.now() - 86400000 * 3).toISOString(),
      updatedAt: new Date(Date.now() - 86400000 * 1).toISOString()
    }
  ],
  canvasTemplates: [
    {
      id: 'tpl_sop_intake',
      name: 'Klinický SOP: Prijatie pacienta',
      description: 'Štandardný operačný postup pre príjem pacienta v ambulancii s Fear-Free protokolom.',
      category: 'SOP',
      contentSkeleton: `<h1>Klinický Štandardný Operačný Postup (SOP): Prijatie Pacienta</h1>
<p><em>Verzia 2.4 | Platnosť od: 2026-01-01 | Schválil: MVDr. Sarah Lin</em></p>

<h2>1. Recepcia (Front Desk)</h2>
<ul>
  <li><strong>Privítanie klienta:</strong> Pozdravte klienta a zvieratko menom v pokojnom, nízkom tóne.</li>
  <li><strong>Fear-Free kontrola:</strong> Ponúknite feromónovú utierku (Adaptil pre psov, Feliway pre mačky) priamo na prepravku.</li>
  <li><strong>Overenie údajov:</strong> Skontrolujte kontaktné údaje a očkovací preukaz v systéme OpenVPM.</li>
</ul>

<h2>2. Veterinárny Techník (Vet Tech)</h2>
<ul>
  <li><strong>Váženie & Triage:</strong> Odvážte pacienta bez stresu (pamlsky na váhe). Zmerajte teplotu a tep.</li>
  <li><strong>Anamnéza:</strong> Zapíšte hlavné problémy zvieratka a doterajšiu liečbu do OpenVPM karty.</li>
</ul>

<h2>3. Veterinárny Lekár (Vet)</h2>
<ul>
  <li><strong>Klinické vyšetrenie:</strong> Vykonajte systematické vyšetrenie (nos-chvost) za prítomnosti majiteľa.</li>
  <li><strong>Plán starostlivosti:</strong> Vysvetlite diagnostiku a navrhnutú liečbu zrozumiteľným, nenaháňajúcim strach tónom.</li>
</ul>`
    },
    {
      id: 'tpl_financial_kpi',
      name: 'Finančný plán a KPIs',
      description: 'Strategický finančný model, cieľové tržby a diagram akvizície klientov.',
      category: 'Strategy',
      contentSkeleton: `<h1>Strategický Finančný Plán & KPIs 2026</h1>
<p>Prehľad finančných scenárov a akvizičného toku pre OpenVPM ambulanciu.</p>

<h2>1. Scenáre Tržieb (Revenue Scenarios)</h2>
<table border="1" style="width:100%; border-collapse: collapse; text-align: left; margin: 16px 0;">
  <thead>
    <tr style="background-color: #f1f5f9;">
      <th style="padding: 10px;">Scenár</th>
      <th style="padding: 10px;">Mesačné Návštevy</th>
      <th style="padding: 10px;">Priemerný Účet (€)</th>
      <th style="padding: 10px;">Mesačný Obrat (€)</th>
      <th style="padding: 10px;">Cieľ Wellness Plánov</th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <td style="padding: 10px;">Konservatívny</td>
      <td style="padding: 10px;">320</td>
      <td style="padding: 10px;">65 €</td>
      <td style="padding: 10px;">20 800 €</td>
      <td style="padding: 10px;">45 aktivácií</td>
    </tr>
    <tr>
      <td style="padding: 10px;"><strong>Cieľový (Base Case)</strong></td>
      <td style="padding: 10px;"><strong>450</strong></td>
      <td style="padding: 10px;"><strong>78 €</strong></td>
      <td style="padding: 10px;"><strong>35 100 €</strong></td>
      <td style="padding: 10px;"><strong>80 aktivácií</strong></td>
    </tr>
    <tr>
      <td style="padding: 10px;">Rastový (Optimistický)</td>
      <td style="padding: 10px;">580</td>
      <td style="padding: 10px;">92 €</td>
      <td style="padding: 10px;">53 360 €</td>
      <td style="padding: 10px;">120 aktivácií</td>
    </tr>
  </tbody>
</table>

<h2>2. Akvizičný Tok Klientov (Aquisition Flowchart)</h2>
<pre class="mermaid">
graph TD
    A[Online Reklama / Google Recenzie] --> B[Sociálne Siete & Edukatívny Príspevok]
    B --> C[Rezervácia cez OpenVPM Portal]
    C --> D[Prvá Návšteva & Fear-Free Zážitok]
    D --> E[Aktivácia Ročného Wellness Plánu]
    E --> F[Lojálny Klient & Odporúčanie]
</pre>`
    },
    {
      id: 'tpl_hr_job_post',
      name: 'Pracovný Inzerát: Asistentka',
      description: 'Empaticky formulovaný pracovný inzerát pre veterinárneho asistenta s dôrazom na Fear-Free.',
      category: 'HR',
      contentSkeleton: `<h1>Pracovná pozícia: Veterinárny Asistent / Asistentka (Fear-Free)</h1>
<p><strong>Miesto práce:</strong> OpenVPM Pet Clinic | <strong>Druh pracovného pomeru:</strong> Plný úväzok / Skrátený úväzok</p>

<h2>O nás</h2>
<p>V OpenVPM Pet Clinic veríme, že návšteva veterinára nemusí byť spojená so stresom. Hľadáme empatického kolegu/kolegyňu, pre ktorého je pohoda zvierat a klientov na prvom mieste.</p>

<h2>Náplň práce</h2>
<ul>
  <li>Asistencia pri vyšetreniach a zákrokoch s využitím Fear-Free metodiky.</li>
  <li>Komunikácia s majiteľmi zvierat pri príjme a odovzdávaní pacientov.</li>
  <li>Starostlivosť o hospitalizovaných pacientov a príprava operačnej sály.</li>
  <li>Práca s veterinárnym softvérom OpenVPM.</li>
</ul>

<h2>Požiadavky</h2>
<ul>
  <li>Láskavý a trpezlivý prístup ku zvieratám.</li>
  <li>Zmysel pre detail, spoľahlivosť a tímový duch.</li>
  <li>Prax vo veterinárnej oblasti je výhodou, nie však podmienkou – radi vás zaškolíme!</li>
</ul>`
    },
    {
      id: 'tpl_client_handout',
      name: 'Klientsky edukačný leták',
      description: 'Dvojjazyčný (SK/HU) leták starostlivosti po operačnom zákroku.',
      category: 'Client_Handout',
      contentSkeleton: `<h1>Edukačný Leták: Starostlivosť po Operačnom Zákroku / Műtét utáni ápolás</h1>
<p>Dôležité pokyny pre majiteľov po prepustení pacienta z domácej opatery.</p>

<table border="1" style="width:100%; border-collapse: collapse;">
  <thead>
    <tr style="background-color: #0d9488; color: white;">
      <th style="padding: 10px; width: 50%;">Slovenský Jazyk (SK)</th>
      <th style="padding: 10px; width: 50%;">Magyar Nyelv (HU)</th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <td style="padding: 10px; vertical-align: top;">
        <h3>1. Odpočinok a Kľud</h3>
        <p>Pacienta umiestnite do teplej, tichej miestnosti bez prievanu. Zamedzte skákaniu na nábytok aspoň 7-10 dní.</p>
        <h3>2. Kŕmenie a Voda</h3>
        <p>Vodu podávajte v malých množstvách. Krmivo ponúknite až večer (polovičnú dávku), ak zviera nezvracia.</p>
        <h3>3. Kontrola Rany</h3>
        <p>Ranu udržujte čistú a suchú. Zamedzte lízaniu rany pomocou ochranného goliera.</p>
      </td>
      <td style="padding: 10px; vertical-align: top;">
        <h3>1. Pihenés és Nyugalom</h3>
        <p>Helyezze a beteget meleg, csendes, huzatmentes helyiségbe. A bútorra ugrálást legalább 7-10 napig kerülje.</p>
        <h3>2. Etetés és Itatás</h3>
        <p>Kis adagokban adjon vizet. Ételt csak este kínáljon (fél adagot), ha a kedvenc nem hány.</p>
        <h3>3. A Seb Ellenőrzése</h3>
        <p>Tartsa a sebet tisztán és szárazon. Akadályozza meg a seb nyalogatását védőgallérral.</p>
      </td>
    </tr>
  </tbody>
</table>`
    }
  ]
};

// ------------------------------------------------------------------
// OPENVPM REST API MOCK ENDPOINTS
// ------------------------------------------------------------------
app.get('/api/dashboard-stats', (req, res) => {
  res.json(mockDB.dashboardStats);
});

app.get('/api/competitor-monitoring', (req, res) => res.json(mockDB.monitoringState));
app.post('/api/competitor-monitoring', (req, res) => {
  mockDB.monitoringState.isMonitoring = req.body.isMonitoring;
  res.json(mockDB.monitoringState);
});

app.get('/api/clients', (req, res) => {
  res.json(mockDB.clients);
});

app.post('/api/sync-brand-kit', (req, res) => {
  mockDB.brandKits[0] = req.body;
  res.json({ success: true });
});

app.get('/api/automations', (req, res) => {
  res.json(mockDB.automations);
});

app.put('/api/automations/:id', (req, res) => {
  const index = mockDB.automations.findIndex(a => a.id === req.params.id);
  if (index !== -1) {
    mockDB.automations[index] = { ...mockDB.automations[index], ...req.body };
    res.json(mockDB.automations[index]);
  } else {
    res.status(404).json({ error: 'Automation not found' });
  }
});

app.get('/api/logs', (req, res) => {
  res.json(mockDB.communicationsLog);
});

app.post('/api/logs/:id/send', (req, res) => {
  const log = mockDB.communicationsLog.find(l => l.id === req.params.id);
  if (!log) return res.status(404).json({ error: 'Log not found' });
  
  log.status = 'sent';
  if (req.body.replyText) {
    log.messageContent = req.body.replyText;
  }
  res.json(log);
});

// ------------------------------------------------------------------
// OPENVPM WEBHOOK LISTENER
// ------------------------------------------------------------------
app.post('/api/webhooks/openvpm', async (req, res) => {
  const { event, clientId, petId, metadata } = req.body;
  
  const client = mockDB.clients.find(c => c.id === clientId);
  if (!client) return res.status(404).json({ error: 'Client not found' });

  // Acknowledge webhook immediately
  res.json({ received: true });

  // Trigger Logic
  let promptContext = '';
  let actionType = 'sms';
  let shouldTrigger = false;

  const isAutomationActive = (eventMappedName: string) => {
    const automation = mockDB.automations.find(a => a.triggerEvent === eventMappedName);
    return automation ? automation.isActive : true;
  };

  // 1. Smart Discharge Ask 2.0
  if (event === 'appointment.completed') {
    if (!isAutomationActive('visit_completed')) return res.json({ ignored: true, reason: 'Automation disabled' });
    const isSurgery = metadata?.serviceType === 'surgery' || metadata?.serviceType === 'emergency';
    const delay = isSurgery ? '24 hours' : '2 hours';
    const toneAdj = isSurgery ? 'Highly empathetic, focus on recovery' : 'Upbeat, ask for a Google Review';
    
    // Check if client previously left a 5-star review (mock logic: check tags)
    if (client.tags.includes('loyal-reviewer')) {
      console.log(`[Webhook] Skipping Discharge Ask for ${client.name} (already a 5★ reviewer).`);
    } else {
      shouldTrigger = true;
      promptContext = `Post-appointment follow-up. Delay: ${delay}. Tone: ${toneAdj}. Service: ${metadata?.serviceType || 'general'}. Generate a message asking for a Google Review or wishing well.`;
    }

    // 3. Wellness Plan Upsell Automation
    if (metadata?.serviceType === 'vaccination_puppy' && !client.activeWellnessPlan) {
      shouldTrigger = true;
      actionType = 'email';
      promptContext += `\nAlso, trigger Wellness Plan Upsell: Calculate savings (e.g., 'Ušetríte 40€ oproti jednotlivým návštevám'). Offer Puppy Wellness Plan for 15€/month. Include 1-click enrollment link to OpenVPM.`;
    }
  }

  // 4. No-Show Rebooking
  if (event === 'appointment.no_show') {
    if (!isAutomationActive('appointment_no_show')) return res.json({ ignored: true, reason: 'Automation disabled' });
    shouldTrigger = true;
    const noShowCount = client.tags.filter(t => t === 'no-show').length + 1; // mock count
    promptContext = `Client did not show up for appointment. Empathetic SMS: 'Stalo sa niečo? Chceme vám pomôcť.' Offer alternative like telemedicine. If this is repeated (count: ${noShowCount}), suggest receptionist call.`;
  }

  if (event === 'wellness_plan.expired') {
    if (!isAutomationActive('vaccine_due') && !isAutomationActive('wellness_plan.expired')) return res.json({ ignored: true, reason: 'Automation disabled' });
    shouldTrigger = true;
    actionType = 'email';
    promptContext = `Wellness plan has expired. Remind them of the benefits (vaccines, checkups) and provide a link to renew.`;
  }

  // 5. IG DM Auto-Responder
  if (event === 'instagram.dm') {
    shouldTrigger = true;
    actionType = 'instagram_dm';
    promptContext = `Analyzuj túto správu z Instagramu: "${metadata?.message || ''}". Urči intent (Booking, Question, Emergency). Vygeneruj 3 návrhy odpovede (od krátkej, po detailnejšiu), ktoré môže personál schváliť. Vráť odpoveď vo formáte JSON obsahujúcom intent a pole suggestedReplies.`;
  }

  if (!shouldTrigger) return;

  let prompt = '';
  if (actionType === 'instagram_dm') {
    prompt = `You are an expert veterinary communicator at ${mockDB.brandKits[0].clinicName}.
Client "${client.name}" sent a message on Instagram.
Goal: ${promptContext}

Output strict JSON matching this interface:
{
  "intent": "Booking" | "Question" | "Emergency" | "Other",
  "suggestedReplies": [ "Suggestion 1", "Suggestion 2", "Suggestion 3" ]
}`;
  } else {
    prompt = `
You are an expert veterinary communicator at ${mockDB.brandKits[0].clinicName}.
Generate a ${actionType} message for client "${client.name}".
Goal: ${promptContext}

CRITICAL AI GUARDRAILS:
1. Language: The output MUST be in Slovak ("sk") and Hungarian ("hu").
2. Fear-Free Tone: Ensure the tone is warm, professional, never fear-mongering, and provides no direct medical diagnoses. Emphasize "pohodlie" instead of "bez bolesti".
3. Add disclaimer if giving advice: "Tieto rady nenahrádzajú veterinárne vyšetrenie".

Output strict JSON:
{
  "sk": "Slovak message text",
  "hu": "Hungarian message text"
}
`;
  }

  try {
    const ai = getAI();
    const response = await ai.models.generateContent({
      model: 'gemini-3.6-flash',
      contents: prompt,
      config: { responseMimeType: 'application/json' }
    });
    
    const rawText = response.text || '{}';
    let parsedJson;
    try {
      parsedJson = JSON.parse(rawText);
    } catch(e) {
      const match = rawText.match(/\{[\s\S]*\}/);
      parsedJson = match ? JSON.parse(match[0]) : (actionType === 'instagram_dm' ? { intent: 'Other', suggestedReplies: [rawText] } : { sk: rawText, hu: rawText });
    }

    let generatedMessage: any = '';
    let parsedIntent = '';
    let parsedReplies: string[] = [];

    if (actionType === 'instagram_dm') {
      generatedMessage = `Instagram DM from ${client.name}`;
      parsedIntent = parsedJson.intent || 'Other';
      parsedReplies = Array.isArray(parsedJson.suggestedReplies) ? parsedJson.suggestedReplies : [];
    } else {
      generatedMessage = client.languagePreference === 'HU' ? (parsedJson.hu || parsedJson.sk) : (parsedJson.sk || parsedJson.hu);
    }

    console.log(`\n===================================`);
    console.log(`[MOCK ${actionType.toUpperCase()} GATEWAY]`);
    console.log(`To: ${client.name} (${client.phone || client.email})`);
    console.log(`Language: ${client.languagePreference}`);
    console.log(`Message: ${generatedMessage}`);
    console.log(`===================================\n`);

    mockDB.communicationsLog.unshift({
      id: 'l' + Date.now(),
      practiceId: client.practiceId,
      clientId: client.id,
      automationId: 'auto_gen',
      status: actionType === 'instagram_dm' ? 'draft' : 'sent',
      timestamp: new Date().toISOString(),
      channel: actionType,
      messageContent: generatedMessage,
      ...(actionType === 'instagram_dm' ? { intent: parsedIntent, suggestedReplies: parsedReplies, originalMessage: metadata?.message } : {})
    } as any);

  } catch(err) {
    console.error('[Webhook AI Error]', err);
  }
});



// ------------------------------------------------------------------
// REVIEWS & REPUTATION MOCK ENDPOINTS
// ------------------------------------------------------------------
const mockReviews = [
  { id: 'r1', platform: 'Google', author: 'Jozef Mak', rating: 5, text: 'Skvelý prístup pána doktora, náš Rex sa vôbec nebál.', date: new Date(Date.now() - 86400000).toISOString(), reply: null },
  { id: 'r2', platform: 'Facebook', author: 'Katarína Nová', rating: 3, text: 'Ceny sú trochu vysoké, ale inak dobrá starostlivosť.', date: new Date(Date.now() - 172800000).toISOString(), reply: null },
  { id: 'r3', platform: 'Google', author: 'Tóth Gábor', rating: 1, text: 'Veľmi dlhé čakanie napriek objednaniu!', date: new Date(Date.now() - 259200000).toISOString(), reply: null },
];

app.get('/api/reviews', (req, res) => {
  res.json(mockReviews);
});

app.post('/api/reviews/:id/reply', async (req, res) => {
  const review = mockReviews.find(r => r.id === req.params.id);
  if (!review) return res.status(404).json({ error: 'Review not found' });

  const prompt = `
You are an expert veterinary practice manager at OpenVPM.
Draft a professional, diplomatic reply to this ${review.platform || 'Google'} Review.
Reviewer: ${review.author}
Rating: ${review.rating}/5
Review Text: "${review.text}"

CRITICAL GUARDRAILS:
1. Maintain boundaries on pricing complaints (don't apologize for value of medical care, but empathize).
2. Express empathy for patient loss or stress.
3. Always prioritize the patient's health.
4. Reply in Slovak (and add a polite greeting in Hungarian if the name sounds Hungarian or review is in Hungarian).
5. Tone: Professional, diplomatic, Fear-Free.

Draft the response text only, no JSON.
`;

  try {
    const ai = getAI();
    const response = await ai.models.generateContent({
      model: 'gemini-3.1-pro-preview',
      contents: prompt
    });
    res.json({ success: true, draft: response.text });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'AI generation failed' });
  }
});

app.post('/api/reviews/:id/send-reply', (req, res) => {
  const review = mockReviews.find(r => r.id === req.params.id);
  if (!review) return res.status(404).json({ error: 'Review not found' });
  review.reply = req.body.replyText;
  res.json({ success: true, review });
});

// ------------------------------------------------------------------
// MAPS ANALYSIS ENDPOINT (COMPETITOR ANALYSIS)
// ------------------------------------------------------------------
app.post('/api/maps-analysis', async (req, res) => {
  const { location } = req.body;
  if (!location) {
    return res.status(400).json({ error: 'Location is required' });
  }

  const prompt = `
Nájdite 5 veterinárnych kliník alebo ambulancií v okolí: ${location}.
Analyzujte ich služby, približné ceny (ak sú dostupné) a recenzie.
Vygenerujte strategický report pre našu kliniku, napr. "Konkurencia nemá Fear-Free prístup -> zamerajte sa na to".
Odpovedajte v slovenskom jazyku.
Formát: Markdown s jasnými odporúčaniami.
`;

  try {
    const ai = getAI();
    const response = await ai.models.generateContent({
      model: "gemini-3.6-flash",
      contents: prompt,
      config: {
        tools: [{ googleMaps: {} }],
      },
    });

    const chunks = response.candidates?.[0]?.groundingMetadata?.groundingChunks;
    let urls: string[] = [];
    if (chunks) {
      chunks.forEach((chunk: any) => {
        if (chunk.web?.uri) {
          urls.push(chunk.web.uri);
        }
      });
    }
    
    // De-duplicate URLs
    urls = Array.from(new Set(urls));

    res.json({
      success: true,
      text: response.text,
      groundingUrls: urls
    });
  } catch (err: any) {
    console.error('Maps analysis error:', err);
    res.status(500).json({ error: 'Failed to analyze competitors' });
  }
});

// ------------------------------------------------------------------
// AI CANVAS REST API ENDPOINTS
// ------------------------------------------------------------------

app.get('/api/canvas/documents', (req, res) => {
  res.json(mockDB.canvasDocuments);
});

app.get('/api/canvas/documents/:id', (req, res) => {
  const doc = mockDB.canvasDocuments.find(d => d.id === req.params.id);
  if (!doc) return res.status(404).json({ error: 'Document not found' });
  res.json(doc);
});

app.post('/api/canvas/documents', (req, res) => {
  const newDoc = {
    id: 'doc_' + Date.now(),
    practiceId: 'p1',
    title: req.body.title || 'Bez názvu',
    content: req.body.content || '',
    status: req.body.status || 'draft',
    authorId: req.body.authorId || 'u1',
    authorName: req.body.authorName || 'MVDr. Sarah Lin',
    tags: req.body.tags || [],
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  };
  mockDB.canvasDocuments.unshift(newDoc);
  res.json(newDoc);
});

app.put('/api/canvas/documents/:id', (req, res) => {
  const index = mockDB.canvasDocuments.findIndex(d => d.id === req.params.id);
  if (index === -1) return res.status(404).json({ error: 'Document not found' });
  mockDB.canvasDocuments[index] = {
    ...mockDB.canvasDocuments[index],
    ...req.body,
    updatedAt: new Date().toISOString()
  };
  res.json(mockDB.canvasDocuments[index]);
});

app.delete('/api/canvas/documents/:id', (req, res) => {
  mockDB.canvasDocuments = mockDB.canvasDocuments.filter(d => d.id !== req.params.id);
  res.json({ success: true });
});

app.get('/api/canvas/templates', (req, res) => {
  res.json(mockDB.canvasTemplates);
});

app.post('/api/canvas/generate', async (req, res) => {
  const { prompt, contextText, actionType, brandKit, useBrandContext } = req.body;

  const primaryModel = 'gemini-3.1-pro-preview';
  const fallbackModels = ['gemini-2.5-pro', 'gemini-3.6-flash', 'gemini-2.5-flash'];

  const clinicName = (useBrandContext && brandKit?.clinicName) ? brandKit.clinicName : (mockDB.brandKits[0]?.clinicName || 'OpenVPM Pet Clinic');
  const tone = (useBrandContext && brandKit?.toneOfVoice) ? brandKit.toneOfVoice : 'Fear-Free, compassionate, reassuring, professional';
  const disclaimer = (useBrandContext && brandKit?.disclaimerText) ? brandKit.disclaimerText : (mockDB.brandKits[0]?.disclaimerText || '');

  let systemPrompt = `You are an expert veterinary practice document author & AI co-pilot for the OpenVPM ecosystem.
Clinic Context:
- Clinic Name: ${clinicName}
- Desired Tone: ${tone}
- Disclaimer: ${disclaimer}

CRITICAL VETERINARY GUARDRAILS & FORMATTING RULES:
1. Always enforce veterinary best practices, Fear-Free handling concepts, non-alarming empathetic language, and non-diagnostic framing for client handouts.
2. Produce clean, structured, semantic HTML or Markdown block elements that can be directly inserted into an editor canvas.
3. Use <h1>, <h2>, <h3>, <p>, <ul>, <li>, <strong>, <em>, <table>, <thead>, <tbody>, <tr>, <th>, <td>.
4. If a decision tree, workflow, or process flow is requested or helpful, embed a Mermaid diagram using <pre class="mermaid">graph TD ...</pre>.
5. Write directly in Slovak language (SK) unless explicitly instructed otherwise.
`;

  let userInstruction = '';
  if (actionType === 'improve') {
    userInstruction = `Vylepši a skvalitni nasledujúci text, aby bol profesionálny, jasný a dobre štruktúrovaný:\n"${contextText}"\nDodatočné pokyny: ${prompt || 'Vylepšiť zrozumiteľnosť'}`;
  } else if (actionType === 'fear_free') {
    userInstruction = `Prepíš nasledujúci text do prísneho "Fear-Free" veterinárneho tónu (stres-redukujúci, upokojujúci, empatický pre majiteľa, bez strašenia):\n"${contextText}"`;
  } else if (actionType === 'summarize') {
    userInstruction = `Skráť a zhrň nasledujúci text do stručných bodov alebo krátkeho súhrnu:\n"${contextText}"`;
  } else if (actionType === 'translate_hu') {
    userInstruction = `Prelož nasledujúci veterinárny text presne do maďarčiny (HU) pri zachovaní odbornej veterinárnej terminológie a Fear-Free tónu:\n"${contextText}"`;
  } else {
    userInstruction = `Vygeneruj nový dokument alebo časť dokumentu na základe požiadavky: "${prompt}".\nExistujúci kontext (ak je k dispozícii):\n"${contextText || ''}"`;
  }

  const fullPrompt = `${systemPrompt}\n\nPožiadavka užívateľa:\n${userInstruction}\n\nVráť IBA HTML/Markdown značky vhodné do dokumentu. Nepridávaj úvodné ani záverečné omáčky.`;

  const ai = getAI();
  const modelsToTry = [primaryModel, ...fallbackModels];

  for (const m of modelsToTry) {
    try {
      const response = await ai.models.generateContent({
        model: m,
        contents: fullPrompt
      });
      const generatedHtml = response.text || '';
      return res.json({
        success: true,
        content: generatedHtml,
        modelUsed: m,
        substitutedModel: m !== primaryModel ? m : undefined
      });
    } catch (err: any) {
      console.warn(`Canvas AI model ${m} failed:`, err.message || err);
    }
  }

  // Fallback if offline
  res.json({
    success: true,
    content: `<h2>${prompt || 'Vygenerovaná sekcia'}</h2>
<p><em>Vygenerované AI Asistentom pre ${clinicName}</em></p>
<p>${contextText ? `Upravené: ${contextText}` : 'Štandardný postup s ohľadom na Fear-Free štandardy starostlivosti.'}</p>`,
    modelUsed: 'local-fallback'
  });
});

// ------------------------------------------------------------------
// SMART CALENDAR GENERATION (80/20 Rule)
// ------------------------------------------------------------------
app.post('/api/generate-calendar', async (req, res) => {
  const { brandKit, startDate } = req.body;
  const start = startDate ? new Date(startDate) : new Date();
  
  const prompt = `
Vytvor 30-dňový obsahový plán pre veterinárnu kliniku s názvom "${brandKit?.clinicName || 'Klinika'}".
Pravidlo 80/20: 80% edukačný/hodnotný obsah, 20% propagačný (napr. Wellness Plán, dentálna hygiena).
Vygeneruj 20 príspevkov rozložených do 30 dní (4-5 príspevkov týždenne).
Každý príspevok by mal obsahovať:
- caption (krátky text v slovenčine, pútavý, s Fear-Free tónom)
- hashtags (zoznam značiek)
- dayOffset (číslo od 0 do 29 reprezentujúce deň v pláne)
- category (vzdelávací, zákulisie, zábava, propagačný)

Vráť striktný JSON vo formáte:
{
  "posts": [
    {
      "dayOffset": 0,
      "category": "vzdelávací",
      "caption": "Text príspevku...",
      "hashtags": ["#vet", "#pes"]
    }
  ]
}
`;

  try {
    const ai = getAI();
    const response = await ai.models.generateContent({
      model: 'gemini-3.1-pro-preview',
      contents: prompt,
      config: { responseMimeType: 'application/json' }
    });

    let rawText = response.text || '{}';
    let parsedJson;
    try {
      parsedJson = JSON.parse(rawText);
    } catch(e) {
      const match = rawText.match(/\{[\s\S]*\}/);
      parsedJson = match ? JSON.parse(match[0]) : { posts: [] };
    }

    res.json({ success: true, plan: parsedJson.posts });
  } catch (err: any) {
    console.error('Calendar generation error:', err);
    res.status(500).json({ error: 'Failed to generate calendar' });
  }
});

// ------------------------------------------------------------------
// POSTIZ / MIXPOST MOCK PUBLISHING ENDPOINT
// ------------------------------------------------------------------
app.post('/api/publish/postiz', (req, res) => {
  const { postId, imageUrl, caption, platforms } = req.body;
  console.log(`[POSTIZ MOCK] Publishing post ${postId} to ${platforms.join(', ')}`);
  console.log(`Caption: ${caption}`);
  console.log(`Image: ${imageUrl.substring(0, 30)}...`);
  
  // In a real integration, we'd make an HTTP request to Postiz API here.
  res.json({ success: true, publishedUrl: 'https://postiz.local/p/' + postId });
});


// ------------------------------------------------------------------
// ADDITIONAL API ENDPOINTS (SPEC COMPLIANCE)
// ------------------------------------------------------------------

app.post('/api/generate-video', async (req, res) => {
  try {
    const { prompt } = req.body;
    const ai = getAI();
    const operation = await ai.models.generateVideos({
      model: 'veo-3.1-lite-generate-preview',
      prompt: prompt || 'A short promotional video for a veterinary clinic',
      config: {
        numberOfVideos: 1,
        resolution: '1080p',
        aspectRatio: '16:9'
      }
    });
    res.json({ operationName: operation.name });
  } catch (err: any) {
    console.error('generate-video error:', err);
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/video-status', async (req, res) => {
  try {
    const { operationName } = req.body;
    const ai = getAI();
    const updated = await ai.operations.getVideosOperation({ operation: { name: operationName } as any });
    if (updated.done) {
      res.json({ done: true, result: { url: `/api/video-download?operationName=${encodeURIComponent(operationName)}` } });
    } else {
      res.json({ done: false });
    }
  } catch (err: any) {
    console.error('video-status error:', err);
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/video-download', async (req, res) => {
  try {
    const { operationName } = req.body.operationName ? req.body : req.query;
    if (!operationName) return res.status(400).send('Missing operationName');
    
    const ai = getAI();
    const updated = await ai.operations.getVideosOperation({ operation: { name: operationName as string } as any });
    
    if (!updated.done) {
      return res.status(400).send('Video generation is not complete yet.');
    }
    
    const uri = updated.response?.generatedVideos?.[0]?.video?.uri;
    if (!uri) {
      return res.status(500).send('Video URI not found.');
    }
    
    const videoRes = await fetch(uri, {
      headers: { 'x-goog-api-key': process.env.GEMINI_API_KEY || '' },
    });
    
    if (!videoRes.ok) {
      return res.status(videoRes.status).send('Failed to fetch video from source');
    }
    
    res.setHeader('Content-Type', 'video/mp4');
    res.setHeader('Content-Disposition', 'attachment; filename="generated-video.mp4"');
    
    if (videoRes.body) {
      const { Readable } = await import('stream');
      Readable.fromWeb(videoRes.body as any).pipe(res);
    } else {
      res.status(500).send('No video body');
    }
  } catch (err: any) {
    console.error('video-download error:', err);
    res.status(500).send(err.message);
  }
});

app.get('/api/innovations', async (req, res) => {
  try {
    const ai = getAI();
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-pro',
      contents: 'Search for the latest 2026 veterinary medicine innovations and AI tools for vet clinics. Return a strict JSON object with "research" (array of { id, title, summary, category, source, date, actionable }) and "tools" (array of { id, name, description, category, price, roi }). Make sure it is highly relevant and factual.',
      config: {
        responseMimeType: 'application/json',
        tools: [{ googleSearch: {} }]
      }
    });
    const parsed = JSON.parse(response.text || '{}');
    res.json(parsed);
  } catch (err: any) {
    console.error('Innovations error:', err);
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/suppliers/search', async (req, res) => {
  try {
    const { query } = req.body;
    const ai = getAI();
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-pro',
      contents: `Search for veterinary suppliers matching: ${query}. Return a strict JSON array of objects with { id, name, rating, match, delivery, categories (array of strings), badge (string) }.`,
      config: {
        responseMimeType: 'application/json',
        tools: [{ googleSearch: {} }]
      }
    });
    const parsed = JSON.parse(response.text || '[]');
    res.json(parsed);
  } catch (err: any) {
    console.error('Suppliers error:', err);
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/pdf-import', async (req, res) => {
  try {
    const { pdfBase64, filename } = req.body;
    const ai = getAI();
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: [
        { inlineData: { data: pdfBase64, mimeType: 'application/pdf' } },
        'Extract all the text and content from this document and format it nicely in Markdown. Suggest a title for it as well. Output strict JSON: { "title": "...", "content": "..." }'
      ],
      config: { responseMimeType: 'application/json' }
    });
    const parsed = JSON.parse(response.text || '{}');
    res.json(parsed);
  } catch (err: any) {
    console.error('PDF import error:', err);
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/chatbot/chat', async (req, res) => {
  try {
    const { message, history } = req.body;
    const ai = getAI();
    
    // Convert history format
    const chatHistory = history.map((msg: any) => ({
      role: msg.role === 'model' ? 'model' : 'user',
      parts: [{ text: msg.text }]
    }));

    const clinicName = mockDB.brandKits[0]?.clinicName || 'Naša klinika';
    const systemInstruction = `You are a helpful triage assistant for ${clinicName}. Follow Fear-Free protocols. Determine if cases are urgent (recommend immediate visit) or routine (book appointment). Be warm, empathetic, and professional. Write in Slovak.`;

    const chat = ai.chats.create({
      model: 'gemini-2.5-flash',
      config: { systemInstruction },
      history: chatHistory
    });

    const result = await chat.sendMessage({ message });
    res.json({ reply: result.text });
  } catch (err: any) {
    console.error('Chatbot error:', err);
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/transcribe-and-generate', async (req, res) => {
  const { audioBase64, mimeType, language = 'sk' } = req.body;
  
  if (!audioBase64) {
    return res.status(400).json({ error: 'No audio provided' });
  }
  const prompt = `Vypočuj si nasledujúci hlasový záznam od veterinára.\n1. Vytvor klinický SOAP záznam (Subjective, Objective, Assessment, Plan) v slovenskom jazyku.\n2. Na základe prípadu vygeneruj 3 varianty príspevku na sociálne siete (edukačný, dramatický, vtipný).\n3. Pridaj povinné upozornenie.\n\nVráť striktný JSON vo formáte:\n{\n  "soapNote": "S - Subjective: ...",\n  "socialPostVariants": [\n    { "type": "edukačný", "caption": "..." }\n  ]\n}`;
  try {
    const ai = getAI();
    const response = await ai.models.generateContent({
      model: 'gemini-3.6-flash',
      contents: [
        prompt,
        { inlineData: { data: audioBase64, mimeType: mimeType || 'audio/webm' } }
      ],
      config: { responseMimeType: 'application/json' }
    });

    const rawText = response.text || '{}';
    let parsedJson;
    try {
      parsedJson = JSON.parse(rawText);
    } catch(e) {
      const match = rawText.match(/\{[\s\S]*\}/);
      parsedJson = match ? JSON.parse(match[0]) : {};
    }

    res.json(parsedJson);
  } catch (err: any) {
    console.error('Transcription error:', err);
    res.status(500).json({ error: 'Failed to transcribe and generate' });
  }
});


// ------------------------------------------------------------------
// VITE MIDDLEWARE SETUP
// ------------------------------------------------------------------
async function startServer() {
  cron.schedule('0 0 * * 0', async () => {
  if (!mockDB.monitoringState.isMonitoring) return;
  console.log('Running weekly competitor monitoring...');
  try {
    const ai = getAI();
    const response = await ai.models.generateContent({
      model: 'gemini-3.6-flash',
      contents: ['Vytvor krátky fiktívny týždenný report o lokálnej veterinárnej konkurencii v Rimavskej Sobote. Zahrň 1-2 aktivity.']
    });
    mockDB.communicationsLog.unshift({
      id: 'l' + Date.now(),
      practiceId: 'p1',
      clientId: 'c1',
      automationId: 'auto_monitor',
      status: 'sent',
      timestamp: new Date().toISOString(),
      channel: 'email',
      messageContent: response.text || 'Report'
    } as any);
  } catch(e) { console.error(e); }
});

if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa'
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
    console.log(`Server listening at http://0.0.0.0:${PORT}`);
  });
}

startServer();
