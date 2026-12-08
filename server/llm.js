/**
 * Server-side LLM proxy. Uses OPENAI_API_KEY / OPENAI_BASE_URL / OPENAI_MODEL.
 * DEMO_MODE returns canned partner replies when no key is configured.
 */

async function chatCompletion({ messages }) {
  const apiKey = process.env.OPENAI_API_KEY || '';
  const baseUrl = (process.env.OPENAI_BASE_URL || 'https://api.openai.com/v1').replace(/\/$/, '');
  const model = process.env.OPENAI_MODEL || 'gpt-4o-mini';

  if (!apiKey) {
    if (process.env.DEMO_MODE === '1' || process.env.DEMO_MODE === 'true') {
      return demoReply(messages);
    }
    const err = new Error('Live coach is not configured. Set OPENAI_API_KEY on the server.');
    err.status = 503;
    throw err;
  }

  const res = await fetch(`${baseUrl}/chat/completions`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model,
      temperature: 0.7,
      messages,
      response_format: { type: 'json_object' },
    }),
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    const err = new Error(`LLM error ${res.status}: ${errText.slice(0, 180) || res.statusText}`);
    err.status = 502;
    throw err;
  }

  const data = await res.json();
  const content = data.choices?.[0]?.message?.content || '{}';
  try {
    return JSON.parse(content);
  } catch (_) {
    return { say: content, memory: '', advance: false, scores: { clarity: 3, specificity: 3, proof: 3 }, tip: '' };
  }
}

function demoReply(messages) {
  const last = messages[messages.length - 1]?.content || '';
  const isAsk = /Ask this interview question/i.test(last);
  if (isAsk) {
    const m = last.match(/Question:\s*(.+)$/s);
    const q = (m && m[1].trim()) || 'Tell me about your company.';
    return {
      say: q,
      memory: '',
      advance: false,
      scores: { clarity: 0, specificity: 0, proof: 0 },
      tip: '',
    };
  }
  const vague = last.length < 120 || !/\d/.test(last);
  return {
    say: vague
      ? 'Too vague. Give me one number — users, revenue, or retention — and who the customer is by name.'
      : 'Good. What’s the riskiest assumption in that plan, and what would falsify it this week?',
    memory: vague ? 'Needs harder metrics' : 'Has a concrete proof point',
    advance: !vague,
    scores: {
      clarity: vague ? 2 : 4,
      specificity: vague ? 2 : 4,
      proof: vague ? 1 : 4,
    },
    tip: vague ? 'Lead with a metric in the first sentence.' : 'Name the falsification test before they ask.',
  };
}

module.exports = { chatCompletion };
