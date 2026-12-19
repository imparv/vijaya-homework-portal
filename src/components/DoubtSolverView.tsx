import { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  Check,
  Copy,
  ImagePlus,
  Loader2,
  Send,
  Trash2,
  X,
} from 'lucide-react';
import {
  CLASS_LEVELS,
  SUBJECTS,
  type ChatMessage,
  type ClassLevel,
  type Subject,
} from '../types';

const STARTER_PROMPTS: Record<Subject, string[]> = {
  Mathematics: [
    'Solve 2x² − 7x + 3 = 0 step by step',
    'Explain Pythagoras theorem with a real example',
    'How do I find the LCM and HCF using prime factorisation?',
  ],
  Science: [
    'Explain Ohm Law and derive H = I²Rt',
    'What is the difference between mitosis and meiosis?',
    'Balance this equation: Fe + H₂O → Fe₃O₄ + H₂',
  ],
  English: [
    'Show the format for a formal letter to the Principal',
    'Explain active vs passive voice with 4 examples',
    'How do I write a strong analytical paragraph?',
  ],
  'Social Studies': [
    'Summarize the key causes of the Non-Cooperation Movement',
    'Explain the difference between federal and unitary governments',
    'What are the main factors affecting soil formation?',
  ],
  Hindi: [
    'अनौपचारिक पत्र का सही प्रारूप उदाहरण सहित समझाएँ',
    'संधि और समास में क्या अंतर है?',
    'अलंकार के प्रमुख प्रकार उदाहरण सहित लिखिए',
  ],
  'Computer Science': [
    'Explain for loop vs while loop in Python with examples',
    'How does binary search work step by step?',
    'What is the difference between RAM and ROM?',
  ],
  Physics: [
    'Derive the lens formula with sign conventions',
    'State Gauss Law and give one application',
    'Explain Newton three laws of motion clearly',
  ],
  Chemistry: [
    'Explain VSEPR shapes of CH₄, NH₃, and H₂O',
    'What is the difference between ionic and covalent bonds?',
    'Define molarity and solve a quick example problem',
  ],
  Biology: [
    'Explain the human double circulation system',
    'Describe the process of photosynthesis light reaction',
    'Compare xylem and phloem transport functions',
  ],
};

function renderFormattedText(text: string) {
  const lines = text.split('\n');
  return (
    <div className="space-y-1.5 text-sm leading-relaxed text-slate-200">
      {lines.map((rawLine, idx) => {
        const line = rawLine.trim();
        if (!line) {
          return <div key={idx} className="h-1.5" />;
        }

        const isFinalAnswer = /^final answer\s*:/i.test(line.replace(/\*\*/g, ''));
        if (isFinalAnswer) {
          return (
            <div
              key={idx}
              className="mt-2 px-3.5 py-2.5 rounded-lg bg-sky-400/12 border border-sky-400/35 text-sky-100 font-medium"
            >
              {line.replace(/\*\*/g, '')}
            </div>
          );
        }

        // Bold inline segments rendered safely without dangerouslySetInnerHTML
        const segments = line.split(/(\*\*[^*]+\*\*)/g);
        const rendered = segments.map((seg, sIdx) => {
          if (seg.startsWith('**') && seg.endsWith('**')) {
            return (
              <strong key={sIdx} className="font-semibold text-white">
                {seg.slice(2, -2)}
              </strong>
            );
          }
          return <span key={sIdx}>{seg}</span>;
        });

        if (/^###?\s+/.test(line)) {
          return (
            <h4 key={idx} className="font-display font-semibold text-slate-50 pt-1">
              {line.replace(/^###?\s+/, '').replace(/\*\*/g, '')}
            </h4>
          );
        }

        return <p key={idx}>{rendered}</p>;
      })}
    </div>
  );
}

interface DoubtSolverViewProps {
  initialSubject: Subject;
  initialClass: ClassLevel;
  prefillQuestion: string;
  onConsumePrefill: () => void;
}

export function DoubtSolverView({
  initialSubject,
  initialClass,
  prefillQuestion,
  onConsumePrefill,
}: DoubtSolverViewProps) {
  const [subject, setSubject] = useState<Subject>(initialSubject);
  const [classLevel, setClassLevel] = useState<ClassLevel>(initialClass);
  const [input, setInput] = useState('');
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [attachedImage, setAttachedImage] = useState<{
    mimeType: string;
    data: string;
    previewUrl: string;
    name: string;
  } | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const messagesEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setSubject(initialSubject);
  }, [initialSubject]);

  useEffect(() => {
    setClassLevel(initialClass);
  }, [initialClass]);

  useEffect(() => {
    if (prefillQuestion) {
      setInput(prefillQuestion);
      onConsumePrefill();
    }
  }, [prefillQuestion, onConsumePrefill]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, sending]);

  const handleImagePick = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      setError('Please upload a PNG, JPEG, or WebP photo of your question.');
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      setError('Question photo must be smaller than 2 MB.');
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      const base64 = result.split(',')[1] ?? '';
      if (!base64) {
        setError('Could not read the selected image.');
        return;
      }
      setError(null);
      setAttachedImage({
        mimeType: file.type,
        data: base64,
        previewUrl: result,
        name: file.name,
      });
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = async (questionOverride?: string) => {
    const question = (questionOverride ?? input).trim();
    if (!question || sending) return;

    setError(null);
    setSending(true);

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      text: question,
      subject,
      classLevel,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      imagePreview: attachedImage?.previewUrl,
    };

    const imagePayload = attachedImage
      ? { mimeType: attachedImage.mimeType, data: attachedImage.data }
      : undefined;

    const historyPayload = messages
      .filter((m) => m.subject === subject && m.classLevel === classLevel)
      .slice(-8)
      .map((m) => ({ role: m.role, text: m.text }));

    setMessages((prev) => [...prev, userMsg]);
    if (!questionOverride) setInput('');
    setAttachedImage(null);

    try {
      const response = await fetch('/api/doubt-solver', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          subject,
          classLevel,
          question,
          history: historyPayload,
          image: imagePayload,
        }),
      });

      const data = (await response.json()) as { answer?: string; error?: string };

      if (!response.ok || !data.answer) {
        setError(data.error || 'Could not generate an answer right now. Please try again.');
        return;
      }

      const aiMsg: ChatMessage = {
        id: `m-${Date.now()}`,
        role: 'model',
        text: data.answer,
        subject,
        classLevel,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };
      setMessages((prev) => [...prev, aiMsg]);
    } catch {
      setError('Network error while contacting the AI tutor. Please check your connection and try again.');
    } finally {
      setSending(false);
    }
  };

  const handleCopy = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId((prev) => (prev === id ? null : prev)), 1500);
    } catch {
      // Clipboard blocked in sandboxed iframe — ignore gracefully
    }
  };

  return (
    <div className="space-y-6 pb-16">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-[#1B2F4A]">
        <div className="space-y-1.5">
          <p className="text-xs font-medium text-sky-300">Subject Doubt Solver</p>
          <h1 className="font-display text-3xl font-semibold text-slate-50">
            AI Study Tutor
          </h1>
          <p className="text-sm text-slate-400 max-w-2xl">
            Pick your subject and class, then ask any homework doubt or upload a question photo for a clear step-by-step explanation.
          </p>
        </div>

        <div className="flex items-center gap-3 self-start md:self-auto">
          <label className="flex items-center gap-2 text-xs text-slate-400">
            <span>Class</span>
            <select
              aria-label="Select class for AI Tutor"
              value={classLevel}
              onChange={(e) => setClassLevel(e.target.value as ClassLevel)}
              className="px-3 py-2 text-sm bg-[#0C1726] border border-[#1B2F4A] rounded-lg text-slate-100 focus:border-sky-400/70 focus:outline-none"
            >
              {CLASS_LEVELS.map((cls) => (
                <option key={cls} value={cls}>
                  {cls}
                </option>
              ))}
            </select>
          </label>
          {messages.length > 0 && (
            <button
              type="button"
              onClick={() => {
                setMessages([]);
                setError(null);
              }}
              aria-label="Clear chat history"
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-300 border border-[#1B2F4A] hover:border-sky-400/50 rounded-lg transition-colors cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              Clear
            </button>
          )}
        </div>
      </div>

      {/* Subject Selector Strip */}
      <div className="flex gap-2 overflow-x-auto pb-1" role="tablist" aria-label="Select subject">
        {SUBJECTS.map((sub) => {
          const active = subject === sub;
          return (
            <button
              key={sub}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setSubject(sub)}
              className={`px-3.5 py-2 text-xs font-medium rounded-lg whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                active
                  ? 'bg-sky-400 text-slate-950 font-semibold'
                  : 'bg-[#0C1726] text-slate-300 border border-[#1B2F4A] hover:border-sky-400/50 hover:text-white'
              }`}
            >
              {sub}
            </button>
          );
        })}
      </div>

      {/* Chat Workspace */}
      <div className="bg-[#0C1726] border border-[#1B2F4A] rounded-2xl flex flex-col min-h-[500px] max-h-[68vh]">
        <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-6">
          {messages.length === 0 ? (
            <div className="h-full flex flex-col justify-center items-start max-w-2xl mx-auto py-8 space-y-6">
              <div className="space-y-2">
                <h2 className="font-display text-xl font-semibold text-slate-100">
                  Ask a {classLevel} {subject} question
                </h2>
                <p className="text-sm text-slate-400">
                  Choose a starter doubt below or type your own textbook question.
                </p>
              </div>
              <div className="w-full space-y-2.5">
                {STARTER_PROMPTS[subject].map((prompt) => (
                  <button
                    key={prompt}
                    type="button"
                    onClick={() => void handleSubmit(prompt)}
                    className="w-full text-left px-4 py-3 text-sm text-slate-200 bg-[#060D18]/90 border border-[#1B2F4A] hover:border-sky-400/50 hover:text-sky-100 rounded-xl transition-colors cursor-pointer"
                  >
                    {prompt}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-[88%] sm:max-w-[78%] rounded-2xl px-4 py-3.5 space-y-2 ${
                    msg.role === 'user'
                      ? 'bg-[#132640] border border-[#243D5C] text-slate-50'
                      : 'bg-[#060D18] border border-[#1B2F4A]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-4 text-[11px] text-slate-400">
                    <span>
                      {msg.role === 'user' ? 'You' : `${msg.subject} Tutor`} · {msg.classLevel} · {msg.timestamp}
                    </span>
                    {msg.role === 'model' && (
                      <button
                        type="button"
                        onClick={() => void handleCopy(msg.id, msg.text)}
                        aria-label="Copy explanation"
                        className="inline-flex items-center gap-1 text-slate-400 hover:text-sky-200 transition-colors cursor-pointer"
                      >
                        {copiedId === msg.id ? (
                          <>
                            <Check className="w-3 h-3 text-emerald-400" />
                            Copied
                          </>
                        ) : (
                          <>
                            <Copy className="w-3 h-3" />
                            Copy
                          </>
                        )}
                      </button>
                    )}
                  </div>

                  {msg.imagePreview && (
                    <img
                      src={msg.imagePreview}
                      alt="Uploaded homework question"
                      className="max-h-56 rounded-lg border border-slate-700 object-contain"
                    />
                  )}

                  {msg.role === 'user' ? (
                    <p className="text-sm whitespace-pre-wrap leading-relaxed">{msg.text}</p>
                  ) : (
                    renderFormattedText(msg.text)
                  )}
                </div>
              </div>
            ))
          )}

          {sending && (
            <div className="flex justify-start">
              <div className="px-4 py-3 rounded-2xl bg-[#060D18] border border-[#1B2F4A] inline-flex items-center gap-2.5 text-sm text-slate-300">
                <Loader2 className="w-4 h-4 animate-spin text-sky-300" />
                Solving your {subject} doubt step by step...
              </div>
            </div>
          )}

          {error && (
            <div
              role="alert"
              className="flex items-start gap-2.5 px-4 py-3 rounded-xl bg-red-950/50 border border-red-800/70 text-sm text-red-200"
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-red-400" />
              <span>{error}</span>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>

        {/* Input Composer */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void handleSubmit();
          }}
          className="p-4 border-t border-[#1B2F4A] bg-[#091321]/85 rounded-b-2xl space-y-3"
        >
          {attachedImage && (
            <div className="flex items-center gap-3 px-3 py-2 rounded-lg bg-[#060D18] border border-slate-700 w-fit">
              <img
                src={attachedImage.previewUrl}
                alt="Question preview"
                className="w-10 h-10 rounded object-cover"
              />
              <span className="text-xs text-slate-300 max-w-[180px] truncate">
                {attachedImage.name}
              </span>
              <button
                type="button"
                onClick={() => setAttachedImage(null)}
                aria-label="Remove attached image"
                className="p-1 text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          <div className="flex items-center gap-2">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/png,image/jpeg,image/webp"
              onChange={handleImagePick}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              aria-label="Attach question photo"
              title="Attach a photo of your question (PNG/JPG/WebP, max 2 MB)"
              className="h-[42px] w-[42px] flex items-center justify-center text-slate-300 hover:text-sky-200 bg-[#060D18] border border-slate-700 hover:border-slate-500 rounded-xl transition-colors shrink-0 cursor-pointer"
            >
              <ImagePlus className="w-4 h-4" />
            </button>

            <textarea
              rows={1}
              aria-label="Type your subject doubt"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  void handleSubmit();
                }
              }}
              placeholder={`Ask any ${classLevel} ${subject} question...`}
              className="flex-1 resize-none h-[42px] leading-[22px] px-4 py-2 text-sm bg-[#060D18] border border-slate-700 rounded-xl text-slate-100 placeholder:text-slate-500 focus:border-sky-400/80 focus:outline-none max-h-36"
            />

            <button
              type="submit"
              disabled={!input.trim() || sending}
              aria-label="Send question"
              className="h-[42px] inline-flex items-center gap-2 px-4 text-sm font-semibold text-slate-950 bg-sky-400 hover:bg-sky-300 disabled:bg-slate-700 disabled:text-slate-400 rounded-xl transition-colors shrink-0 cursor-pointer disabled:cursor-not-allowed"
            >
              <Send className="w-4 h-4" />
              <span className="hidden sm:inline">Ask</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
