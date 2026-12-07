import React, { useEffect, useRef, useState } from 'react';
import { Bot, Check, Clipboard, LoaderCircle, MessageCircle, Plus, RotateCcw, Send, Trash2 } from 'lucide-react';
import { api } from '../api.js';

const starters = [
  'Analyse my spending this month.',
  'Where is most of my money going?',
  'Find potentially unnecessary expenses.',
  'How can I improve my savings?',
  'Compare this period with the previous period.',
  'Suggest a better allocation for my income.',
];

export default function VaultoAI({ startMonth, endMonth }) {
  const [messages, setMessages] = useState([{ role: 'assistant', content: "Hello! I'm Vaulto AI, your personal financial assistant. I can analyse your recorded spending, compare periods, and help you think through savings and budgets." }]);
  const [conversationId, setConversationId] = useState(null);
  const [conversations, setConversations] = useState([]);
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);
  const bottom = useRef(null);
  const lastPrompt = useRef('');
  useEffect(() => { bottom.current?.scrollIntoView({ behavior: 'smooth', block: 'end' }); }, [messages, busy]);
  useEffect(() => { api.aiConversations().then(setConversations).catch(() => {}); }, []);

  async function send(text = input) {
    const prompt = text.trim();
    if (!prompt || busy) return;
    lastPrompt.current = prompt;
    setInput(''); setError(''); setMessages(previous => [...previous, { role: 'user', content: prompt }]); setBusy(true);
    try {
      const result = await api.aiChat({ message: prompt, conversation_id: conversationId, start_month: startMonth, end_month: endMonth });
      setConversationId(result.conversation_id);
      setMessages(previous => [...previous, { role: 'assistant', content: result.reply }]);
      api.aiConversations().then(setConversations).catch(() => {});
    } catch (requestError) { setError(requestError.message || 'Unable to reach Vaulto AI.'); }
    finally { setBusy(false); }
  }
  async function openConversation(id) {
    setError(''); setBusy(true);
    try { const result = await api.aiConversation(id); setConversationId(result.id); setMessages(result.messages.length ? result.messages : []); }
    catch (requestError) { setError(requestError.message); }
    finally { setBusy(false); }
  }
  async function removeConversation(id) {
    try { await api.deleteAIConversation(id); setConversations(items => items.filter(item => item.id !== id)); if (id === conversationId) fresh(); }
    catch (requestError) { setError(requestError.message); }
  }
  function fresh() { setConversationId(null); setMessages([{ role: 'assistant', content: "Hello! I'm Vaulto AI. Ask me about your recorded spending, savings, or budget." }]); setError(''); }
  const latestAnswer = [...messages].reverse().find(item => item.role === 'assistant')?.content;
  async function copyAnswer() { if (!latestAnswer) return; await navigator.clipboard.writeText(latestAnswer); setCopied(true); setTimeout(() => setCopied(false), 1300); }

  return <section className="vaulto-ai spotlight-card" aria-label="Vaulto AI financial assistant">
    <div className="vaulto-ai-head"><span className="vaulto-ai-icon"><Bot size={19}/></span><div><small>YOUR FINANCIAL ASSISTANT</small><h2>Vaulto AI</h2><p>Answers use your real records for {startMonth} through {endMonth}.</p></div><button className="ai-new-chat" onClick={fresh}><Plus size={15}/> New chat</button></div>
    {conversations.length > 0 && <div className="ai-history" aria-label="Previous conversations">{conversations.slice(0, 5).map(item => <div key={item.id} className={conversationId === item.id ? 'active' : ''}><button onClick={() => openConversation(item.id)} title={item.title}><MessageCircle size={13}/><span>{item.title}</span></button><button className="ai-delete-chat" aria-label={`Delete ${item.title}`} onClick={() => removeConversation(item.id)}><Trash2 size={13}/></button></div>)}</div>}
    <div className="ai-messages" aria-live="polite">
      {messages.map((message, index) => <article className={`ai-message ${message.role}`} key={`${index}-${message.created_at || ''}`}><span>{message.role === 'assistant' ? <Bot size={15}/> : 'You'}</span><p>{message.content}</p></article>)}
      {busy && <div className="ai-loading"><LoaderCircle size={16}/> Vaulto AI is analysing your records…</div>}
      <div ref={bottom}/>
    </div>
    {messages.some(message => message.role === 'user') && <div className="ai-answer-tools"><button onClick={copyAnswer}><Clipboard size={13}/>{copied ? 'Copied' : 'Copy latest answer'}</button><button disabled={busy} onClick={() => send(lastPrompt.current)}><RotateCcw size={13}/> Regenerate</button></div>}
    {error && <div className="ai-error" role="alert">{error} <button onClick={() => send(lastPrompt.current)}>Retry</button></div>}
    {messages.length <= 1 && <div className="ai-starters">{starters.map(prompt => <button key={prompt} disabled={busy} onClick={() => send(prompt)}>{prompt}</button>)}</div>}
    <form className="ai-compose" onSubmit={event => { event.preventDefault(); send(); }}><textarea aria-label="Message Vaulto AI" placeholder="Ask about your spending, savings, or budget…" rows="2" maxLength="2000" value={input} onChange={event => setInput(event.target.value)} onKeyDown={event => { if (event.key === 'Enter' && !event.shiftKey) { event.preventDefault(); send(); } }}/><button type="submit" aria-label="Send message" disabled={busy || !input.trim()}><Send size={17}/></button></form>
    <p className="ai-disclaimer">AI can make mistakes. Check figures against your records. Not financial or investment advice.</p>
  </section>;
}
