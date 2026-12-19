import type { User } from 'firebase/auth';
import { useEffect, useRef, useState } from 'react';
import { AlertCircle, Loader2, Send, Snowflake, X } from 'lucide-react';
import {
  markThreadReadByStudent,
  sendStudentContactMessage,
  subscribeMyContactThread,
  subscribeThreadMessages,
} from '../services/firestoreService';
import type {
  ClassLevel,
  ContactChatMessage,
  ContactThread,
  Section,
} from '../types';
import { CONTACT_MESSAGE_MAX, validateContactMessage } from '../utils/portalLogic';

interface ContactSnowflakeWidgetProps {
  user: User | null;
  selectedClass: ClassLevel;
  selectedSection: Section;
  onSignIn: () => void;
}

function formatMessageTime(value: unknown): string {
  if (!value) return 'Just now';
  if (typeof value === 'object' && value !== null && 'toDate' in value && typeof (value as { toDate: unknown }).toDate === 'function') {
    try {
      const date = (value as { toDate: () => Date }).toDate();
      return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    } catch {
      return '';
    }
  }
  return '';
}

export function ContactSnowflakeWidget({
  user,
  selectedClass,
  selectedSection,
  onSignIn,
}: ContactSnowflakeWidgetProps) {
  const [open, setOpen] = useState(false);
  const [thread, setThread] = useState<ContactThread | null>(null);
  const [messages, setMessages] = useState<ContactChatMessage[]>([]);
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const endRef = useRef<HTMLDivElement | null>(null);

  const canChat = Boolean(user && user.emailVerified);

  useEffect(() => {
    if (!canChat || !user) {
      setThread(null);
      setMessages([]);
      return;
    }

    const unsubThread = subscribeMyContactThread(
      user.uid,
      (nextThread) => {
        setThread(nextThread);
        if (open && nextThread && nextThread.unreadForStudent > 0) {
          void markThreadReadByStudent(user.uid);
        }
      },
      () => {
        // Ignore transient offline listener issues
      }
    );

    const unsubMessages = subscribeThreadMessages(
      user.uid,
      (nextMessages) => setMessages(nextMessages),
      () => {
        // Thread may not exist yet — safe to start empty
      }
    );

    return () => {
      unsubThread();
      unsubMessages();
    };
  }, [canChat, user, open]);

  useEffect(() => {
    if (open && canChat && user && thread && thread.unreadForStudent > 0) {
      void markThreadReadByStudent(user.uid);
    }
  }, [open, canChat, user, thread]);

  useEffect(() => {
    if (open) {
      endRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages.length, open]);

  const handleSend = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!user || !canChat) return;

    const validation = validateContactMessage(draft);
    if (!validation.valid) {
      setError(validation.error || 'Please type a message.');
      return;
    }

    setError(null);
    setSending(true);
    try {
      await sendStudentContactMessage({
        studentUid: user.uid,
        studentName: user.displayName || user.email?.split('@')[0] || 'Student',
        studentEmail: user.email || '',
        studentClass: selectedClass,
        studentSection: selectedSection,
        text: draft,
      });
      setDraft('');
    } catch {
      setError('Could not send your message. Please try again.');
    } finally {
      setSending(false);
    }
  };

  const unreadCount = thread?.unreadForStudent ?? 0;

  return (
    <div className="fixed bottom-5 right-5 z-40 flex flex-col items-end gap-3">
      {/* Chat Popup Window */}
      {open && (
        <section
          role="dialog"
          aria-modal="false"
          aria-label="Contact Parv chat"
          className="w-[calc(100vw-2.5rem)] sm:w-[360px] h-[460px] max-h-[75vh] bg-[#0C1726]/95 backdrop-blur-md border border-[#243D5C] rounded-2xl shadow-[0_20px_60px_rgba(2,6,23,0.75)] flex flex-col overflow-hidden"
        >
          {/* Header */}
          <div className="px-4 py-3.5 bg-[#091321] border-b border-[#1B2F4A] flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-8 h-8 rounded-full bg-sky-400/15 border border-sky-300/35 flex items-center justify-center shrink-0">
                <Snowflake className="w-4 h-4 text-sky-200" />
              </div>
              <div className="min-w-0">
                <h2 className="font-display text-sm font-semibold text-slate-50 truncate">
                  Chat with Parv
                </h2>
                <p className="text-[11px] text-sky-200/80 truncate">
                  Vijay School · Contact Us
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close Contact Us chat"
              className="p-1.5 text-slate-400 hover:text-white hover:bg-[#132640] rounded-lg transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Body */}
          {!canChat ? (
            <div className="flex-1 p-6 flex flex-col items-center justify-center text-center gap-4">
              <div className="w-12 h-12 rounded-2xl bg-sky-400/10 border border-sky-300/30 flex items-center justify-center">
                <Snowflake className="w-6 h-6 text-sky-200" />
              </div>
              <div className="space-y-1.5">
                <h3 className="font-display text-base font-semibold text-slate-100">
                  Message Parv Directly
                </h3>
                <p className="text-xs text-slate-400 leading-relaxed max-w-[260px]">
                  Sign in with Google so your conversation stays private and Parv can reply right back to you here.
                </p>
              </div>
              <button
                type="button"
                onClick={onSignIn}
                className="px-5 py-2.5 text-xs font-semibold text-[#060D18] bg-sky-300 hover:bg-sky-200 rounded-lg transition-colors cursor-pointer"
              >
                Sign In with Google
              </button>
            </div>
          ) : (
            <>
              <div className="flex-1 overflow-y-auto p-4 space-y-3">
                {messages.length === 0 ? (
                  <div className="h-full flex flex-col items-center justify-center text-center px-4 gap-2">
                    <p className="text-sm font-medium text-slate-200">
                      Hi {user?.displayName?.split(' ')[0] || 'there'}!
                    </p>
                    <p className="text-xs text-slate-400 leading-relaxed">
                      Send a message to Parv about homework, sections, timetable updates, or anything on the portal.
                    </p>
                  </div>
                ) : (
                  messages.map((msg) => {
                    const isMine = msg.senderRole === 'student';
                    return (
                      <div
                        key={msg.id}
                        className={`flex ${isMine ? 'justify-end' : 'justify-start'}`}
                      >
                        <div
                          className={`max-w-[82%] rounded-2xl px-3.5 py-2.5 space-y-1 ${
                            isMine
                              ? 'bg-sky-400 text-slate-950 rounded-br-sm'
                              : 'bg-[#112238] border border-[#243D5C] text-slate-100 rounded-bl-sm'
                          }`}
                        >
                          <p className={`text-[10px] font-medium ${isMine ? 'text-slate-900/75' : 'text-sky-200'}`}>
                            {isMine ? 'You' : 'Parv'}
                            {formatMessageTime(msg.createdAt) ? ` · ${formatMessageTime(msg.createdAt)}` : ''}
                          </p>
                          <p className="text-xs sm:text-[13px] whitespace-pre-wrap break-words leading-relaxed">
                            {msg.text}
                          </p>
                        </div>
                      </div>
                    );
                  })
                )}
                <div ref={endRef} />
              </div>

              {error && (
                <div className="mx-3 mb-2 px-3 py-2 rounded-lg bg-red-950/60 border border-red-800/70 text-[11px] text-red-200 flex items-center gap-2">
                  <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              <form
                onSubmit={(e) => void handleSend(e)}
                className="p-3 bg-[#091321] border-t border-[#1B2F4A] flex items-end gap-2"
              >
                <div className="flex-1">
                  <label htmlFor="contact-parv-input" className="sr-only">
                    Message Parv
                  </label>
                  <textarea
                    id="contact-parv-input"
                    rows={1}
                    maxLength={CONTACT_MESSAGE_MAX}
                    value={draft}
                    onChange={(e) => setDraft(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && !e.shiftKey) {
                        e.preventDefault();
                        void handleSend();
                      }
                    }}
                    placeholder="Write a message to Parv..."
                    className="w-full resize-none px-3 py-2 text-xs sm:text-sm bg-[#060D18] border border-[#243D5C] rounded-xl text-slate-100 placeholder:text-slate-500 focus:border-sky-300/80 focus:outline-none max-h-24"
                  />
                </div>
                <button
                  type="submit"
                  disabled={sending || !draft.trim()}
                  aria-label="Send message to Parv"
                  className="p-2.5 bg-sky-300 hover:bg-sky-200 disabled:bg-[#1B2F4A] disabled:text-slate-500 text-[#060D18] rounded-xl transition-colors cursor-pointer shrink-0"
                >
                  {sending ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Send className="w-4 h-4" />
                  )}
                </button>
              </form>
            </>
          )}
        </section>
      )}

      {/* Floating Snowflake Contact Us Button */}
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-label={open ? 'Close Contact Us chat' : 'Contact Us — Chat with Parv'}
        aria-expanded={open}
        className="group relative inline-flex items-center gap-2.5 px-4 py-3 rounded-full bg-[#0C1726]/92 hover:bg-[#132640] border border-sky-300/50 hover:border-sky-200 text-slate-50 shadow-[0_8px_28px_rgba(14,165,233,0.3)] backdrop-blur-md transition-all cursor-pointer"
      >
        <span className="w-8 h-8 rounded-full bg-sky-400/18 border border-sky-200/40 flex items-center justify-center">
          {open ? (
            <X className="w-4 h-4 text-sky-200" />
          ) : (
            <Snowflake className="w-4.5 h-4.5 text-sky-200 transition-transform duration-500 group-hover:rotate-90" />
          )}
        </span>
        <span className="text-xs font-semibold tracking-wide text-sky-50 pr-1 whitespace-nowrap">
          Contact Us
        </span>
        {unreadCount > 0 && !open && (
          <span
            aria-label={`${unreadCount} unread replies from Parv`}
            className="absolute -top-1 -right-1 min-w-[20px] h-5 px-1.5 rounded-full bg-sky-300 text-[#060D18] text-[10px] font-bold flex items-center justify-center tabular-nums"
          >
            {unreadCount}
          </span>
        )}
      </button>
    </div>
  );
}
