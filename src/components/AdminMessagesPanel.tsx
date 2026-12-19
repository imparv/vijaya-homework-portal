import type { User } from 'firebase/auth';
import { useEffect, useRef, useState } from 'react';
import { Loader2, MessageSquare, Send, Trash2 } from 'lucide-react';
import {
  markThreadReadByAdmin,
  removeContactThread,
  sendAdminContactReply,
  subscribeThreadMessages,
} from '../services/firestoreService';
import type { ContactChatMessage, ContactThread } from '../types';
import { CONTACT_MESSAGE_MAX, validateContactMessage } from '../utils/portalLogic';

interface AdminMessagesPanelProps {
  adminUser: User;
  threads: ContactThread[];
  selectedThreadId: string | null;
  onSelectThread: (threadId: string | null) => void;
  onFeedback: (msg: { type: 'success' | 'error'; text: string }) => void;
}

function formatShortTime(value: unknown): string {
  if (!value) return '';
  if (typeof value === 'object' && value !== null && 'toDate' in value && typeof (value as { toDate: unknown }).toDate === 'function') {
    try {
      const date = (value as { toDate: () => Date }).toDate();
      return date.toLocaleString([], {
        day: '2-digit',
        month: 'short',
        hour: '2-digit',
        minute: '2-digit',
      });
    } catch {
      return '';
    }
  }
  return '';
}

export function AdminMessagesPanel({
  adminUser,
  threads,
  selectedThreadId,
  onSelectThread,
  onFeedback,
}: AdminMessagesPanelProps) {
  const [messages, setMessages] = useState<ContactChatMessage[]>([]);
  const [replyDraft, setReplyDraft] = useState('');
  const [sending, setSending] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const endRef = useRef<HTMLDivElement | null>(null);

  const activeThread = threads.find((t) => t.id === selectedThreadId) ?? threads[0] ?? null;

  useEffect(() => {
    if (!activeThread) {
      setMessages([]);
      return;
    }

    if (activeThread.unreadForAdmin > 0) {
      void markThreadReadByAdmin(activeThread.id);
    }

    const unsub = subscribeThreadMessages(
      activeThread.id,
      (nextMsgs) => setMessages(nextMsgs),
      () => {
        onFeedback({ type: 'error', text: 'Could not load messages for this conversation.' });
      }
    );

    return () => unsub();
  }, [activeThread?.id]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length, activeThread?.id]);

  const handleSendReply = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!activeThread) return;

    const validation = validateContactMessage(replyDraft);
    if (!validation.valid) {
      onFeedback({ type: 'error', text: validation.error || 'Please enter a reply.' });
      return;
    }

    setSending(true);
    try {
      await sendAdminContactReply({
        threadId: activeThread.id,
        adminUid: adminUser.uid,
        adminName: 'Parv',
        text: replyDraft,
      });
      setReplyDraft('');
    } catch {
      onFeedback({ type: 'error', text: 'Failed to send reply. Please try again.' });
    } finally {
      setSending(false);
    }
  };

  const handleDeleteThread = async () => {
    if (!activeThread) return;
    try {
      await removeContactThread(activeThread.id);
      setConfirmDelete(false);
      onSelectThread(null);
      onFeedback({ type: 'success', text: 'Conversation deleted.' });
    } catch {
      onFeedback({ type: 'error', text: 'Could not delete conversation.' });
    }
  };

  if (threads.length === 0) {
    return (
      <div className="bg-[#0C1726] border border-[#1B2F4A] rounded-2xl p-12 text-center space-y-2">
        <MessageSquare className="w-8 h-8 text-sky-300/60 mx-auto" />
        <h2 className="font-display text-lg font-semibold text-slate-100">
          No Student Messages Yet
        </h2>
        <p className="text-sm text-slate-400 max-w-md mx-auto">
          When students click the floating snowflake Contact Us button and send a message to Parv, their conversations will appear here in real time so you can reply.
        </p>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 min-h-[540px]">
      {/* Thread List */}
      <aside className="bg-[#0C1726] border border-[#1B2F4A] rounded-2xl overflow-hidden flex flex-col">
        <div className="px-4 py-3.5 border-b border-[#1B2F4A] bg-[#091321] flex items-center justify-between">
          <h2 className="font-display text-sm font-semibold text-slate-100">
            Conversations ({threads.length})
          </h2>
        </div>
        <div className="divide-y divide-[#1B2F4A]/70 overflow-y-auto max-h-[500px]">
          {threads.map((thread) => {
            const isSelected = activeThread?.id === thread.id;
            return (
              <button
                key={thread.id}
                type="button"
                onClick={() => {
                  setConfirmDelete(false);
                  onSelectThread(thread.id);
                }}
                className={`w-full text-left px-4 py-3.5 transition-colors cursor-pointer space-y-1 ${
                  isSelected ? 'bg-[#132640]' : 'hover:bg-[#0F1E33]'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-medium text-slate-100 truncate">
                    {thread.studentName}
                  </span>
                  {thread.unreadForAdmin > 0 && (
                    <span className="min-w-[20px] h-5 px-1.5 rounded-full bg-sky-300 text-[#060D18] text-[10px] font-bold flex items-center justify-center tabular-nums">
                      {thread.unreadForAdmin}
                    </span>
                  )}
                </div>
                <p className="text-[11px] text-sky-200/80">
                  {thread.studentClass} · Section {thread.studentSection}
                </p>
                <p className="text-xs text-slate-400 truncate">{thread.lastMessage}</p>
              </button>
            );
          })}
        </div>
      </aside>

      {/* Active Conversation */}
      <section className="lg:col-span-2 bg-[#0C1726] border border-[#1B2F4A] rounded-2xl overflow-hidden flex flex-col max-h-[620px]">
        {activeThread && (
          <>
            <div className="px-5 py-3.5 border-b border-[#1B2F4A] bg-[#091321] flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="font-display text-base font-semibold text-slate-50">
                  {activeThread.studentName}
                </h3>
                <p className="text-xs text-slate-400">
                  {activeThread.studentClass} · Section {activeThread.studentSection}
                  {activeThread.studentEmail ? ` · ${activeThread.studentEmail}` : ''}
                </p>
              </div>
              {confirmDelete ? (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setConfirmDelete(false)}
                    className="px-2.5 py-1 text-xs text-slate-300 border border-[#243D5C] rounded-md cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleDeleteThread()}
                    className="px-2.5 py-1 text-xs font-medium bg-red-600 text-white rounded-md cursor-pointer"
                  >
                    Delete
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmDelete(true)}
                  aria-label="Delete conversation"
                  className="p-2 text-slate-400 hover:text-red-400 hover:bg-[#132640] rounded-lg cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              )}
            </div>

            <div className="flex-1 overflow-y-auto p-5 space-y-3 min-h-[320px]">
              {messages.map((msg) => {
                const isAdminMsg = msg.senderRole === 'admin';
                return (
                  <div
                    key={msg.id}
                    className={`flex ${isAdminMsg ? 'justify-end' : 'justify-start'}`}
                  >
                    <div
                      className={`max-w-[82%] rounded-2xl px-4 py-2.5 space-y-1 ${
                        isAdminMsg
                          ? 'bg-sky-400 text-slate-950 rounded-br-sm'
                          : 'bg-[#060D18] border border-[#1B2F4A] text-slate-100 rounded-bl-sm'
                      }`}
                    >
                      <p className={`text-[10px] font-medium ${isAdminMsg ? 'text-slate-900/75' : 'text-sky-200'}`}>
                        {isAdminMsg ? 'Parv (You)' : msg.senderName}
                        {formatShortTime(msg.createdAt) ? ` · ${formatShortTime(msg.createdAt)}` : ''}
                      </p>
                      <p className="text-sm whitespace-pre-wrap break-words leading-relaxed">
                        {msg.text}
                      </p>
                    </div>
                  </div>
                );
              })}
              <div ref={endRef} />
            </div>

            <form
              onSubmit={(e) => void handleSendReply(e)}
              className="p-4 bg-[#091321] border-t border-[#1B2F4A] flex items-end gap-2.5"
            >
              <textarea
                rows={1}
                maxLength={CONTACT_MESSAGE_MAX}
                value={replyDraft}
                onChange={(e) => setReplyDraft(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    void handleSendReply();
                  }
                }}
                placeholder={`Reply to ${activeThread.studentName} as Parv...`}
                className="flex-1 resize-none px-3.5 py-2.5 text-sm bg-[#060D18] border border-[#243D5C] rounded-xl text-slate-100 placeholder:text-slate-500 focus:border-sky-300/80 focus:outline-none max-h-28"
              />
              <button
                type="submit"
                disabled={sending || !replyDraft.trim()}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 text-xs font-semibold text-[#060D18] bg-sky-300 hover:bg-sky-200 disabled:bg-[#1B2F4A] disabled:text-slate-500 rounded-xl transition-colors cursor-pointer shrink-0"
              >
                {sending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                Reply
              </button>
            </form>
          </>
        )}
      </section>
    </div>
  );
}
