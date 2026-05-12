"use client";
import { useEffect, useState, useRef } from "react";
import { createClient } from "../lib/supabaseClient";

interface Message {
  id: string;
  sender_id: string;
  sender_email: string;
  content: string;
  created_at: string;
}

export default function Chat({
  user,
  prefillMessage,
  contextLabel,
  activeTaskId,
}: {
  user: any;
  prefillMessage?: string;
  contextLabel?: string | null;
  activeTaskId?: string | null;
}) {
  const supabase = createClient();
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const taskToken = activeTaskId ? `[[task:${activeTaskId}]]` : "";

  const isMessageInCurrentThread = (content: string) => {
    if (!taskToken) {
      return !content.includes("[[task:");
    }
    return content.includes(taskToken);
  };

  const stripTaskToken = (content: string) => content.replace(/\[\[task:[^\]]+\]\]\s*/g, "");
  const formatMessageTime = (isoDate: string) => {
    const parsed = new Date(isoDate);
    if (Number.isNaN(parsed.getTime())) return "";
    return parsed.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  };

  useEffect(() => {
    setLoading(true);
    setError("");

    const fetchMessages = async () => {
      const { data, error } = await supabase
        .from("messages")
        .select("*")
        .order("created_at", { ascending: true });

      if (error) {
        setError(`Unable to load messages: ${error.message}`);
      } else if (data) {
        setMessages((data as Message[]).filter((msg: Message) => isMessageInCurrentThread(msg.content)));
      }
      setLoading(false);
    };
    fetchMessages();

    const channel = supabase
      .channel('realtime:messages')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'messages' }, (payload: any) => {
        if (payload.eventType === 'INSERT') {
          const insertedMessage = payload.new as Message;
          if (isMessageInCurrentThread(insertedMessage.content)) {
            setMessages(prev => (prev.some((msg) => msg.id === insertedMessage.id) ? prev : [...prev, insertedMessage]));
          }
        }
      })
      .subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
  }, [activeTaskId]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  useEffect(() => {
    if (!prefillMessage) return;
    setInput((currentValue) => (currentValue.trim() ? currentValue : prefillMessage));
  }, [prefillMessage]);

  const sendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim()) return;
    setError("");

    const finalContent = taskToken ? `${taskToken} ${input.trim()}` : input.trim();

    const { data: insertedMessage, error: insertError } = await supabase
      .from("messages")
      .insert({
        sender_id: user.id,
        sender_email: user.email,
        content: finalContent,
      })
      .select("*")
      .maybeSingle();

    if (insertError) {
      setError(`Unable to send message: ${insertError.message}`);
      return;
    }

    if (insertedMessage && isMessageInCurrentThread(insertedMessage.content)) {
      setMessages((prev) => (prev.some((msg) => msg.id === insertedMessage.id) ? prev : [...prev, insertedMessage]));
    }

    setInput("");
  };

  if (loading) return <div className="text-sm text-slate-600">Loading chat...</div>;

  return (
    <div className="mx-auto mt-6 flex h-[34rem] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-[0_20px_55px_rgba(15,23,42,0.08)] text-slate-900">
      {contextLabel && (
        <div className="mx-4 mt-4 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-700">
          Messaging context: {contextLabel}
        </div>
      )}
      {error && (
        <div className="mx-4 mt-3 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
          {error}
        </div>
      )}
      <div className="flex-1 overflow-y-auto bg-slate-50 px-4 py-4">
        {messages.length === 0 ? (
          <div className="flex h-full items-center justify-center text-sm text-slate-500">
            No messages yet. Start the conversation.
          </div>
        ) : messages.map((msg: Message) => {
          const isMine = msg.sender_id === user.id;
          return (
          <div key={msg.id} className={`mb-3 flex ${isMine ? "justify-end" : "justify-start"}`}>
            <div className={`max-w-[80%] ${isMine ? "items-end" : "items-start"} flex flex-col`}>
              <span className="mb-1 text-[11px] text-slate-500">{msg.sender_email}</span>
              <span
                className={`inline-block rounded-2xl px-4 py-2 text-sm leading-relaxed shadow-sm ${
                  isMine
                    ? "rounded-br-md bg-slate-900 text-white"
                    : "rounded-bl-md border border-slate-200 bg-white text-slate-900"
                }`}
              >
                {stripTaskToken(msg.content)}
              </span>
              <span className="mt-1 text-[10px] text-slate-500">{formatMessageTime(msg.created_at)}</span>
            </div>
          </div>
          );
        })}
        <div ref={messagesEndRef} />
      </div>
      <form onSubmit={sendMessage} className="flex gap-2 border-t border-slate-200 bg-white p-3">
        <input
          className="flex-1 rounded-full border border-slate-300 bg-white px-4 py-2.5 text-sm text-slate-900 outline-none transition placeholder:text-slate-500 focus:border-slate-400 focus:ring-2 focus:ring-slate-200"
          value={input}
          onChange={e => setInput(e.target.value)}
          placeholder="Type a message..."
        />
        <button type="submit" className="rounded-full bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-slate-800">Send</button>
      </form>
    </div>
  );
}
