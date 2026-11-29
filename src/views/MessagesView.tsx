// src/views/MessagesView.tsx
import React, { useState } from 'react';
import { ArrowLeft, Phone, Send } from 'lucide-react';
import type { ChatThread } from '../types/rentio';

interface MessagesViewProps {
  chats: ChatThread[];
  activeChatId: string | null;
  onSelectChat: (id: string | null) => void;
  onSendMessage: (chatId: string, text: string) => void;
}

export const MessagesView: React.FC<MessagesViewProps> = ({
  chats,
  activeChatId,
  onSelectChat,
  onSendMessage,
}) => {
  const [draft, setDraft] = useState('');
  const activeChat = chats.find((c) => c.id === activeChatId) ?? null;

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeChat || !draft.trim()) return;
    onSendMessage(activeChat.id, draft.trim());
    setDraft('');
  };

  if (activeChat) {
    const waHref = activeChat.partnerPhone
      ? `https://wa.me/${activeChat.partnerPhone}?text=${encodeURIComponent(
          `Hola ${activeChat.partnerName}, seguimos conversando sobre "${activeChat.apartmentTitle}" desde Rentio.`
        )}`
      : null;

    return (
      <div className="flex flex-col h-[72vh] rounded-3xl border border-blue-100 dark:border-slate-800 bg-white/90 dark:bg-slate-900/90 overflow-hidden">
        {/* Header del chat con botón de WhatsApp arriba si hay número */}
        <div className="px-4 py-3 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2 bg-white/80 dark:bg-slate-900/80 backdrop-blur-md">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={() => onSelectChat(null)}
              aria-label="Volver a chats"
              className="p-1.5 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <img
              src={activeChat.partnerAvatar}
              alt={activeChat.partnerName}
              className="w-10 h-10 rounded-full object-cover shrink-0"
            />
            <div className="min-w-0">
              <p className="font-bold text-sm text-slate-900 dark:text-white truncate">
                {activeChat.partnerName}
              </p>
              <p className="text-[11px] text-blue-600 dark:text-sky-400 truncate">
                {activeChat.apartmentTitle}
              </p>
            </div>
          </div>

          {waHref && (
            <a
              href={waHref}
              target="_blank"
              rel="noopener noreferrer"
              className="shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold"
            >
              <Phone className="w-3.5 h-3.5" /> WhatsApp
            </a>
          )}
        </div>

        {/* Mensajes */}
        <div className="flex-1 overflow-y-auto p-4 space-y-2.5 bg-blue-50/40 dark:bg-slate-950/40">
          {activeChat.messages.map((msg) => {
            const isMe = msg.senderId === 'me';
            return (
              <div
                key={msg.id}
                className={`flex ${isMe ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-[80%] px-3.5 py-2 rounded-2xl text-sm ${
                    isMe
                      ? 'bg-blue-600 text-white rounded-br-sm'
                      : 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white rounded-bl-sm shadow-xs'
                  }`}
                >
                  <p>{msg.text}</p>
                  <span
                    className={`block text-[10px] mt-1 text-right ${
                      isMe ? 'text-blue-100' : 'text-slate-400'
                    }`}
                  >
                    {msg.timestamp}
                  </span>
                </div>
              </div>
            );
          })}
        </div>

        {/* Input */}
        <form
          onSubmit={handleSend}
          className="p-3 border-t border-slate-100 dark:border-slate-800 flex items-center gap-2 bg-white dark:bg-slate-900"
        >
          <input
            type="text"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder="Escribí un mensaje..."
            className="flex-1 px-4 py-2 rounded-full border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
          <button
            type="submit"
            aria-label="Enviar mensaje"
            className="p-2.5 rounded-full bg-blue-600 hover:bg-blue-700 text-white"
          >
            <Send className="w-4 h-4" />
          </button>
        </form>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <header>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Mensajes</h1>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Consultas sobre apartamentos y coordinación de visitas
        </p>
      </header>

      <div className="space-y-2.5">
        {chats.map((chat) => {
          const lastMsg = chat.messages[chat.messages.length - 1];
          return (
            <button
              key={chat.id}
              type="button"
              onClick={() => onSelectChat(chat.id)}
              className="w-full text-left p-4 rounded-3xl border border-blue-100 dark:border-slate-800 bg-white/90 dark:bg-slate-900/85 hover:border-blue-300 transition-all flex items-center gap-3.5"
            >
              <img
                src={chat.partnerAvatar}
                alt={chat.partnerName}
                className="w-12 h-12 rounded-full object-cover shrink-0"
              />
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <p className="font-bold text-sm text-slate-900 dark:text-white truncate">
                    {chat.partnerName}
                  </p>
                  <span className="text-[11px] text-slate-400">{lastMsg?.timestamp}</span>
                </div>
                <p className="text-xs font-medium text-blue-600 dark:text-sky-400 truncate">
                  {chat.apartmentTitle}
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5">
                  {lastMsg?.text ?? 'Sin mensajes aún'}
                </p>
              </div>
              {chat.unreadCount > 0 && (
                <span className="px-2 py-0.5 rounded-full bg-blue-600 text-white text-xs font-bold">
                  {chat.unreadCount}
                </span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
};