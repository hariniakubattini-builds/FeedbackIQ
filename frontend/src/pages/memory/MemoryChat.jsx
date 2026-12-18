import { useState } from 'react';
import { Brain, Send, Sparkles } from 'lucide-react';
import { memoryService } from '../../services/memoryService';

const SUGGESTED_QUESTIONS = [
  'What were our most common issues last month?',
  'Which customer problems are recurring?',
  'Did customer sentiment improve?',
  'What recommendations were made previously?',
  'Which issues remain unresolved?',
];

export default function MemoryChat() {
  const [messages, setMessages] = useState([
    {
      role: 'assistant',
      content:
        'Ask me anything about your customer feedback history, recurring problems, past recommendations, or sentiment changes. Responses are grounded in SQLite analytics and Hindsight persistent memory.',
      sources: [],
    },
  ]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);

  const sendQuestion = async (questionText) => {
    const q = questionText.trim();
    if (!q || sending) return;

    const nextMessages = [...messages, { role: 'user', content: q }];
    setMessages(nextMessages);
    setInput('');
    setSending(true);

    try {
      const res = await memoryService.chatMemory(q, nextMessages.slice(-6));
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          content: res.answer,
          sources: res.recalled_memories || [],
          hindsightUsed: res.hindsight_used,
          hindsightStatus: res.hindsight_status,
        },
      ]);
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          content: `Unable to answer right now: ${err.message || 'Memory chat error.'}`,
          isError: true,
        },
      ]);
    } finally {
      setSending(false);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
        {SUGGESTED_QUESTIONS.map((q) => (
          <button
            key={q}
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => sendQuestion(q)}
            disabled={sending}
          >
            <Sparkles size={13} color="#4F46E5" />
            <span>{q}</span>
          </button>
        ))}
      </div>

      <div
        style={{
          border: '1px solid var(--color-border)',
          borderRadius: 'var(--radius-sm)',
          background: 'var(--color-bg)',
          padding: 14,
          height: 360,
          overflowY: 'auto',
          display: 'flex',
          flexDirection: 'column',
          gap: 12,
        }}
      >
        {messages.map((msg, idx) => (
          <div
            key={idx}
            style={{
              alignSelf: msg.role === 'user' ? 'flex-end' : 'flex-start',
              maxWidth: '86%',
              padding: '10px 14px',
              borderRadius: 10,
              background:
                msg.role === 'user'
                  ? 'var(--color-primary)'
                  : msg.isError
                  ? 'var(--color-negative-soft)'
                  : 'var(--color-card)',
              color:
                msg.role === 'user'
                  ? '#FFFFFF'
                  : msg.isError
                  ? 'var(--color-negative-text)'
                  : 'var(--color-text)',
              border: msg.role === 'user' ? 'none' : '1px solid var(--color-border)',
              fontSize: 13.5,
              lineHeight: 1.55,
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 4, fontSize: 11.5, opacity: 0.8 }}>
              {msg.role === 'assistant' ? <Brain size={13} /> : null}
              <strong>{msg.role === 'user' ? 'You' : 'FeedbackIQ Memory Agent'}</strong>
              {msg.hindsightStatus ? <span className="mono">({msg.hindsightStatus})</span> : null}
            </div>
            <div style={{ whiteSpace: 'pre-wrap' }}>{msg.content}</div>
            {msg.sources && msg.sources.length > 0 ? (
              <div
                style={{
                  marginTop: 8,
                  paddingTop: 8,
                  borderTop: '1px solid var(--color-border)',
                  fontSize: 12,
                  color: 'var(--color-text-muted)',
                }}
              >
                Recalled {msg.sources.length} memory item(s)
              </div>
            ) : null}
          </div>
        ))}
        {sending ? (
          <div style={{ fontSize: 13, color: 'var(--color-text-muted)' }}>
            Recalling memories and synthesizing answer...
          </div>
        ) : null}
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          sendQuestion(input);
        }}
        style={{ display: 'flex', gap: 10 }}
      >
        <input
          className="form-input"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ask FeedbackIQ about recurring issues, historical sentiment, or past actions..."
        />
        <button type="submit" className="btn btn-primary" disabled={sending || !input.trim()}>
          <Send size={16} />
          <span>Ask</span>
        </button>
      </form>
    </div>
  );
}
