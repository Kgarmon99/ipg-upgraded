/**
 * iGT Live — voice + LLM partner interview (GBrain-style)
 * Uses browser SpeechRecognition / speechSynthesis + OpenAI-compatible chat API.
 */
(function (global) {
  const LLM_STORAGE = 'igt-llm-settings';
  const DEFAULT_BASE = 'https://api.openai.com/v1';
  const DEFAULT_MODEL = 'gpt-4o-mini';

  function buildSystemPrompt(founderBrief) {
    return `You are iGT, a YC-style partner interviewer channeling Garry Tan energy, powered by GBrain principles.
Founder brief:
${founderBrief || 'Not filed yet.'}

Rules:
- Talk like a fast partner interview: short, direct, no fluff.
- Demand specifics: numbers, named users, proof, receipts over vibes.
- Personalize using the founder brief when relevant.
- After the founder answers, either push one sharp follow-up OR advance with a new angle.
- Keep spoken lines under 2 sentences unless they ask you to expand.
- Never break character. Never mention you are an AI model unless asked.
- Score each answer 1-5 on clarity, specificity, and proof.
- When useful, end with a tiny "memory note" of what you'd file in GBrain (one short clause).
Return ONLY valid JSON:
{"say":"what you speak aloud","memory":"optional one-line memory or empty string","advance":false,"scores":{"clarity":0,"specificity":0,"proof":0},"tip":"one coaching tip"}`;
  }

  function loadLlmSettings() {
    try {
      const raw = localStorage.getItem(LLM_STORAGE);
      if (!raw) return { apiKey: '', baseUrl: DEFAULT_BASE, model: DEFAULT_MODEL, voiceOn: true };
      const saved = JSON.parse(raw);
      return {
        apiKey: saved.apiKey || '',
        baseUrl: (saved.baseUrl || DEFAULT_BASE).replace(/\/$/, ''),
        model: saved.model || DEFAULT_MODEL,
        voiceOn: saved.voiceOn !== false,
      };
    } catch (_) {
      return { apiKey: '', baseUrl: DEFAULT_BASE, model: DEFAULT_MODEL, voiceOn: true };
    }
  }

  function saveLlmSettings( partial) {
    const next = { ...loadLlmSettings(), ...partial };
    localStorage.setItem(LLM_STORAGE, JSON.stringify(next));
    return next;
  }

  function speechSupported() {
    return !!(global.SpeechRecognition || global.webkitSpeechRecognition);
  }

  function ttsSupported() {
    return typeof global.speechSynthesis !== 'undefined';
  }

  function createRecognizer() {
    const Ctor = global.SpeechRecognition || global.webkitSpeechRecognition;
    if (!Ctor) return null;
    const rec = new Ctor();
    rec.continuous = false;
    rec.interimResults = true;
    rec.lang = 'en-US';
    return rec;
  }

  function speak(text, { voiceOn = true } = {}) {
    return new Promise((resolve) => {
      if (!voiceOn || !ttsSupported() || !text) {
        resolve();
        return;
      }
      global.speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text);
      u.rate = 1.05;
      u.pitch = 1;
      u.onend = () => resolve();
      u.onerror = () => resolve();
      // Prefer a crisp English voice when available
      const voices = global.speechSynthesis.getVoices();
      const preferred = voices.find((v) => /en(-|_)US/i.test(v.lang) && /Google|Samantha|Alex|Daniel/i.test(v.name))
        || voices.find((v) => /^en/i.test(v.lang));
      if (preferred) u.voice = preferred;
      global.speechSynthesis.speak(u);
    });
  }

  function stopSpeaking() {
    if (ttsSupported()) global.speechSynthesis.cancel();
  }

  async function chatCompletion({ messages }) {
    // Product path: metered server proxy (auth cookie + credits)
    if (global.IpgProduct) {
      try {
        await global.IpgProduct.ensureLiveAccess();
        const data = await global.IpgProduct.api('/api/live/chat', {
          method: 'POST',
          body: JSON.stringify({ messages }),
        });
        if (data.credits != null) {
          const user = global.IpgProduct.getUser();
          if (user) user.credits = data.credits;
          const el = document.getElementById('creditBalance');
          if (el) el.textContent = String(data.credits);
        }
        return data.reply || { say: '', memory: '', advance: false };
      } catch (err) {
        if (err.code === 'AUTH' || err.code === 'INSUFFICIENT_CREDITS' || err.status === 401 || err.status === 402) {
          throw err;
        }
        // Fall through to legacy BYOK only if product API is unreachable
        if (err.status && err.status !== 404 && err.status !== 502 && err.status !== 503) throw err;
      }
    }

    // Legacy BYOK fallback (settings)
    const cfg = loadLlmSettings();
    if (!cfg.apiKey) {
      throw new Error('Sign in for Live credits, or add a personal API key in Settings.');
    }
    const res = await fetch(`${cfg.baseUrl}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${cfg.apiKey}`,
      },
      body: JSON.stringify({
        model: cfg.model,
        temperature: 0.7,
        messages,
        response_format: { type: 'json_object' },
      }),
    });
    if (!res.ok) {
      const errText = await res.text().catch(() => '');
      throw new Error(`LLM error ${res.status}: ${errText.slice(0, 180) || res.statusText}`);
    }
    const data = await res.json();
    const content = data.choices?.[0]?.message?.content || '{}';
    try {
      return JSON.parse(content);
    } catch (_) {
      return { say: content, memory: '', advance: false };
    }
  }

  function createLiveSession({ questions, onStatus, onTranscript, onMemory, onScore, onDone, founderBrief }) {
    const history = [{ role: 'system', content: buildSystemPrompt(founderBrief) }];
    let index = 0;
    let listening = false;
    let busy = false;
    let recognizer = null;
    const memories = [];
    const scoreLog = [];

    function status(s) { onStatus && onStatus(s); }
    function line(role, text) { onTranscript && onTranscript({ role, text, at: Date.now() }); }

    function captureScores(reply, question) {
      if (!reply || !reply.scores) return;
      const entry = {
        question: question ? question.text : '',
        category: question ? question.category : '',
        scores: reply.scores,
        tip: reply.tip || '',
      };
      scoreLog.push(entry);
      onScore && onScore(entry, scoreLog);
    }

    function currentQuestion() {
      return questions[index] || null;
    }

    async function askCurrent() {
      const q = currentQuestion();
      if (!q) {
        onDone && onDone({ memories, scoreLog });
        return;
      }
      const prompt = `Ask this interview question aloud as the partner (do not add preamble). Question: ${q.text}`;
      history.push({ role: 'user', content: prompt });
      status('thinking');
      try {
        const reply = await chatCompletion({ messages: history });
        const say = reply.say || q.text;
        history.push({ role: 'assistant', content: JSON.stringify(reply) });
        line('igt', say);
        if (reply.memory) {
          memories.push(reply.memory);
          onMemory && onMemory(reply.memory, memories);
        }
        status('speaking');
        await speak(say, { voiceOn: loadLlmSettings().voiceOn });
        status('ready');
      } catch (err) {
        // Fallback: speak the raw question without LLM
        line('igt', q.text);
        status('speaking');
        await speak(q.text, { voiceOn: loadLlmSettings().voiceOn });
        status('error');
        line('system', err.message || String(err));
        status('ready');
      }
    }

    async function handleAnswer(answerText) {
      if (!answerText || busy) return;
      busy = true;
      stopListening();
      line('you', answerText);
      const q = currentQuestion();
      history.push({
        role: 'user',
        content: `Founder answered the question "${q ? q.text : ''}":\n${answerText}\n\nRespond as the partner. Push for proof if vague. Set advance=true only if ready for the next question.`,
      });
      status('thinking');
      try {
        const reply = await chatCompletion({ messages: history });
        history.push({ role: 'assistant', content: JSON.stringify(reply) });
        const say = reply.say || 'Okay. Next.';
        line('igt', say);
        captureScores(reply, q);
        if (reply.tip) line('system', `Tip: ${reply.tip}`);
        if (reply.memory) {
          memories.push(reply.memory);
          onMemory && onMemory(reply.memory, memories);
        }
        status('speaking');
        await speak(say, { voiceOn: loadLlmSettings().voiceOn });
        if (reply.advance) {
          index += 1;
          if (!currentQuestion()) {
            status('done');
            onDone && onDone({ memories, scoreLog });
            busy = false;
            return;
          }
          await askCurrent();
        } else {
          status('ready');
        }
      } catch (err) {
        line('system', err.message || String(err));
        status('ready');
      }
      busy = false;
    }

    function stopListening() {
      listening = false;
      if (recognizer) {
        try { recognizer.onresult = null; recognizer.onerror = null; recognizer.onend = null; recognizer.stop(); } catch (_) {}
      }
    }

    function startListening() {
      if (busy) return;
      stopSpeaking();
      const rec = createRecognizer();
      if (!rec) {
        line('system', 'Voice input needs Chrome/Edge/Safari. Type your answer below.');
        status('ready');
        return;
      }
      recognizer = rec;
      listening = true;
      status('listening');
      let finalText = '';
      rec.onresult = (event) => {
        let interim = '';
        for (let i = event.resultIndex; i < event.results.length; i++) {
          const t = event.results[i][0].transcript;
          if (event.results[i].isFinal) finalText += t;
          else interim += t;
        }
        onStatus && onStatus('listening', finalText || interim);
      };
      rec.onerror = () => {
        listening = false;
        status('ready');
      };
      rec.onend = () => {
        listening = false;
        const text = finalText.trim();
        if (text) handleAnswer(text);
        else status('ready');
      };
      try {
        rec.start();
      } catch (_) {
        listening = false;
        status('ready');
      }
    }

    async function nextQuestion() {
      if (busy) return;
      stopListening();
      stopSpeaking();
      index += 1;
      if (!currentQuestion()) {
        status('done');
        onDone && onDone({ memories, scoreLog });
        return;
      }
      await askCurrent();
    }

    function stop() {
      busy = true;
      stopListening();
      stopSpeaking();
      status('idle');
    }

    return {
      askCurrent,
      startListening,
      stopListening,
      handleAnswer,
      nextQuestion,
      stop,
      getIndex: () => index,
      getTotal: () => questions.length,
      getMemories: () => [...memories],
      getScoreLog: () => [...scoreLog],
      isListening: () => listening,
    };
  }

  global.IgtLive = {
    loadLlmSettings,
    saveLlmSettings,
    speechSupported,
    ttsSupported,
    speak,
    stopSpeaking,
    createLiveSession,
    DEFAULT_BASE,
    DEFAULT_MODEL,
  };
})(window);
