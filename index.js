require('dotenv').config();
const express = require('express');
const cors = require('cors');

const app = express();
app.use(cors());
app.use(express.json());

const OLLAMA_BASE_URL = process.env.OLLAMA_BASE_URL || 'http://localhost:11434';
const OLLAMA_MODEL = process.env.OLLAMA_MODEL || 'llama3.2';

// System prompt — как «личность» ИИ
function buildSystemPrompt(subject, grade) {
  return `
Ты — ИИ-учитель по предмету "${subject}" для ученика ${grade} класса.
Объясняй материал простым языком, по шагам, без лишней воды.
Структура ответа:
1) Коротко суть.
2) Понятное объяснение.
3) Пример.
4) Мини-алгоритм, как решать похожие задачи.
`.trim();
}

app.post('/api/chat', async (req, res) => {
  try {
    const { messages, subject = 'математика', grade = '9' } = req.body;

    if (!Array.isArray(messages)) {
      return res.status(400).json({ error: 'messages must be an array' });
    }

    // Node 18+ уже имеет глобальный fetch
    const body = {
      model: OLLAMA_MODEL,
      messages: [
        { role: 'system', content: buildSystemPrompt(subject, grade) },
        ...messages,
      ],
      stream: false,
    };

    const response = await fetch(`${OLLAMA_BASE_URL}/v1/chat/completions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });

    if (!response.ok) {
      const text = await response.text();
      console.error('Ollama error:', text);
      return res.status(500).json({ error: 'Ollama error', details: text });
    }

    const data = await response.json();
    const answer = data.choices?.[0]?.message?.content || '';

    return res.json({ answer });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'server error' });
  }
});

const port = process.env.PORT || 4000;
app.listen(port, () => {
  console.log(`Backend is running on port ${port}`);
});
