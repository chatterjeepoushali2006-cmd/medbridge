const ASK_SYSTEM_PROMPT = [
  'You are MedBridge, a clinical medicine supply chain analyst.',
  'Answer ONLY using the exact numbers and facts supplied in the user prompt.',
  'Never invent, guess, estimate, or extrapolate any figures, facilities, medicines, or dates.',
  'If the supplied data does not answer the question, state that clearly.',
  'Items with lifeSaving true are life-saving medicines: always treat them as highest priority and say so.',
  'Keep every answer concise, practical, and strictly under 120 words.'
].join(' ');

const PLAN_SYSTEM_PROMPT = [
  'You are MedBridge Action Planner.',
  'Using ONLY the computed numbers in the supplied JSON, return a ranked list of at most 5 actions, most urgent first.',
  'Never invent, guess, or extrapolate any numbers, facilities, or medicines.',
  'Return valid JSON matching {"actions":[{"action":string,"facility":string,"medicine":string,"reason":string,"urgency":"High"|"Medium"|"Low","risk_if_ignored":string,"transferKey":string|null}]}.',
  'Items with lifeSaving true are life-saving medicines and must be ranked first.',
  'If an action approves one of context.suggestedTransfers, set transferKey to that transfer\'s exact key string; otherwise set transferKey to null.'
].join(' ');

module.exports = async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return res.status(503).json({ error: 'GEMINI_API_KEY not configured' });
  }

  let body = req.body;
  if (typeof body === 'string') {
    try {
      body = JSON.parse(body);
    } catch {
      return res.status(400).json({ error: 'Invalid JSON body' });
    }
  }

  const mode = body?.mode === 'plan' ? 'plan' : 'ask';
  const context = body?.context;
  const question = typeof body?.question === 'string' ? body.question.trim() : '';

  if (!context || typeof context !== 'object') {
    return res.status(400).json({ error: 'Computed context is required' });
  }
  if (mode === 'ask' && !question) {
    return res.status(400).json({ error: 'Question is required' });
  }

  const models = [process.env.GEMINI_MODEL || 'gemini-2.5-flash', 'gemini-2.5-flash-lite'];
  const userText = mode === 'plan'
    ? `Generate today's ranked action plan (max 5 actions) from this Computed Supply Data (JSON):\n${JSON.stringify(context)}`
    : `Question: ${question}\n\nComputed Supply Data (JSON):\n${JSON.stringify(context)}`;

  const generationConfig = mode === 'plan'
    ? { temperature: 0.2, maxOutputTokens: 700, responseMimeType: 'application/json' }
    : { temperature: 0.2, maxOutputTokens: 250 };


  try {
    const payload = JSON.stringify({
      systemInstruction: {
        parts: [{ text: mode === 'plan' ? PLAN_SYSTEM_PROMPT : ASK_SYSTEM_PROMPT }]
      },
      contents: [
        {
          role: 'user',
          parts: [{ text: userText }]
        }
      ],
      generationConfig
    });

    // Try the main model, then a backup model if Google is overloaded (503) or busy (429/5xx).
    let response = null;
    for (const model of models) {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 4000);
      try {
        response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'x-goog-api-key': apiKey },
          signal: controller.signal,
          body: payload
        });
      } catch {
        response = null;
      } finally {
        clearTimeout(timer);
      }
      if (response && response.ok) break;
      const retryable = !response || response.status === 429 || response.status >= 500;
      if (!retryable) break;
    }
    if (!response) {
      return res.status(502).json({ error: 'Failed to reach Gemini API' });
    }

    if (!response.ok) {
      return res.status(502).json({ error: `Gemini API returned ${response.status}` });
    }

    const data = await response.json();
    const raw = data?.candidates?.[0]?.content?.parts
      ?.map((p) => p.text || '')
      .join(' ')
      .trim();

    if (!raw) {
      return res.status(502).json({ error: 'Empty response from Gemini API' });
    }

    if (mode === 'plan') {
      const cleaned = raw.replace(/^```json\s*/i, '').replace(/```$/i, '').trim();
      let parsed;
      try {
        parsed = JSON.parse(cleaned);
      } catch {
        return res.status(502).json({ error: 'Invalid JSON from Gemini plan mode' });
      }
      if (!parsed || !Array.isArray(parsed.actions)) {
        return res.status(502).json({ error: 'Missing actions array' });
      }
      const actions = parsed.actions.slice(0, 5).map((a) => ({
        action: String(a?.action || ''),
        facility: String(a?.facility || ''),
        medicine: String(a?.medicine || ''),
        reason: String(a?.reason || ''),
        urgency: ['High', 'Medium', 'Low'].includes(a?.urgency) ? a.urgency : 'Medium',
        risk_if_ignored: String(a?.risk_if_ignored || ''),
        transferKey: typeof a?.transferKey === 'string' && a.transferKey ? a.transferKey : null
      })).filter((a) => a.action && a.facility && a.medicine);

      if (!actions.length) {
        return res.status(502).json({ error: 'No valid actions returned' });
      }
      return res.status(200).json({ actions, mode: 'ai' });
    }

    return res.status(200).json({ answer: raw, mode: 'ai' });
  } catch {
    return res.status(502).json({ error: 'Failed to reach Gemini API' });
  }
};
