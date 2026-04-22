import { useState, useRef, useEffect } from "react";
import { useAuth } from "../lib/auth-context";

let nextMessageId = 1;

function createMessage(role, content, extra = {}) {
  return {
    id: nextMessageId++,
    role,
    content,
    timestamp: new Date(),
    ...extra,
  };
}

function mergeStreamChunk(previous, incoming) {
  const prev = String(previous || "");
  const next = String(incoming || "");

  if (!next) return prev;
  if (!prev) return next;
  if (prev.endsWith(next)) return prev;

  const maxOverlap = Math.min(prev.length, next.length, 400);
  for (let i = maxOverlap; i > 0; i -= 1) {
    if (prev.slice(-i) === next.slice(0, i)) {
      return prev + next.slice(i);
    }
  }

  return prev + next;
}

function normalizeBotText(text) {
  return String(text || "")
    .replace(/https?:\/\/[^\s]+/g, "")
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .replace(/[ \t]{2,}/g, " ")
    .trim();
}

export default function BotPage() {
  const { user } = useAuth();
  const [messages, setMessages] = useState([
    createMessage(
      "bot",
      "Hello! I'm your property assistant. Ask me about listings, prices, locations, or anything about properties in Hawassa!"
    )
  ]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [streaming, setStreaming] = useState(false);
  const messagesEndRef = useRef(null);
  const [quickActions] = useState([
    "Show me houses for sale in Tabor",
    "Find land under 2 million ETB",
    "Apartments for rent in Hawassa",
    "How do I post a listing?",
  ]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  async function sendMessage(messageText) {
    if (!messageText.trim() || loading) return;

    const userMessage = createMessage("user", messageText);
    const botMessage = createMessage("bot", "", {
      streaming: true,
      results: [],
    });

    setMessages(prev => [...prev, userMessage, botMessage]);
    setInput("");
    setLoading(true);
    setStreaming(true);

    try {
      const response = await fetch(`${import.meta.env.VITE_API_BASE || "http://localhost:3000/api"}/bot/chat/stream`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(user ? { "Authorization": `Bearer ${localStorage.getItem("token")}` } : {}),
        },
        body: JSON.stringify({ message: messageText }),
      });

      if (!response.ok || !response.body) {
        throw new Error(`Streaming request failed: ${response.status}`);
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();

      let buffer = "";
      let fullResponse = "";

      const updateBotMessage = (updater) => {
        setMessages(prev => prev.map((msg) => {
          if (msg.id !== botMessage.id) return msg;
          return updater(msg);
        }));
      };

      const handleEvent = (payload) => {
        if (payload.type === "token") {
          fullResponse = mergeStreamChunk(fullResponse, payload.content);
          const cleanContent = normalizeBotText(fullResponse);
          updateBotMessage((msg) => ({ ...msg, content: cleanContent }));
          return;
        }

        if (payload.type === "results") {
          updateBotMessage((msg) => ({ ...msg, results: payload.results || [] }));
          return;
        }

        if (payload.type === "error") {
          updateBotMessage((msg) => ({
            ...msg,
            content: payload.message || "Something went wrong.",
            streaming: false,
          }));
          return;
        }

        if (payload.type === "done") {
          updateBotMessage((msg) => ({ ...msg, streaming: false }));
        }
      };

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const events = buffer.split("\n\n");
        buffer = events.pop() || "";

        for (const eventChunk of events) {
          const lines = eventChunk.split("\n");
          for (const line of lines) {
            if (!line.startsWith("data: ")) continue;
            try {
              const data = JSON.parse(line.slice(6));
              handleEvent(data);
            } catch (e) {
              // Skip invalid JSON
            }
          }
        }
      }

      if (buffer.trim().startsWith("data: ")) {
        try {
          const data = JSON.parse(buffer.trim().slice(6));
          handleEvent(data);
        } catch {
          // no-op
        }
      }

      setMessages(prev => prev.map((msg) => (
        msg.id === botMessage.id ? { ...msg, streaming: false } : msg
      )));
    } catch (error) {
      setMessages(prev => prev.map((msg) => (
        msg.id === botMessage.id
          ? { ...msg, content: "Sorry, I encountered an error. Please try again.", streaming: false }
          : msg
      )));
    } finally {
      setLoading(false);
      setStreaming(false);
    }
  }

  function handleQuickAction(action) {
    sendMessage(action);
  }

  return (
    <div className="min-h-screen bg-[radial-gradient(circle_at_10%_0%,#f1f5ff,transparent_35%),radial-gradient(circle_at_90%_100%,#ecfeff,transparent_35%),#f8fafc]">
      <div className="container py-6 md:py-8">
        <div className="max-w-4xl mx-auto">
          {/* Header */}
          <div className="bg-white/90 backdrop-blur rounded-2xl shadow-soft border border-light-200 p-6 mb-6">
            <div className="flex items-center gap-4">
              <div className="w-16 h-16 bg-gradient-to-br from-energy-400 to-energy-500 rounded-2xl flex items-center justify-center text-3xl shadow-vibrant">
                🤖
              </div>
              <div>
                <h1 className="text-2xl font-display font-bold text-dark-800">
                  AI Property Assistant
                </h1>
                <p className="text-dark-600">
                  Ask me anything about properties in Hawassa
                </p>
              </div>
            </div>

          </div>

          {/* Chat Messages */}
          <div className="bg-white/95 backdrop-blur rounded-2xl shadow-soft border border-light-200 mb-6 overflow-hidden">
            <div className="h-[56vh] min-h-[460px] overflow-y-auto p-4 md:p-6 space-y-4">
                            {messages.map((msg) => (
                <div
                  key={msg.id}
                  className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}
                >
                  <div className={`max-w-[88%] md:max-w-[72%] ${msg.role === "user" ? "order-2" : "order-1"}`}>
                    {msg.role === "bot" && (
                      <div className="flex items-center gap-2 mb-1">
                        <span className="text-xl">🤖</span>
                        <span className="text-sm font-medium text-dark-600">Assistant</span>
                      </div>
                    )}
                    
                    <div className={`rounded-2xl px-4 py-3 ${
                      msg.role === "user"
                        ? "bg-gradient-to-br from-primary-500 to-primary-600 text-white shadow-sm"
                        : "bg-light-100 text-dark-800 border border-light-200"
                    }`}>
                      <p className="whitespace-pre-wrap break-words">
                        {msg.content}
                        {msg.streaming && (
                          <span className="inline-block w-2 h-5 bg-current animate-pulse ml-1 align-middle" />
                        )}
                      </p>
                    </div>

                    {/* Property Results - Clean Cards */}
                    {msg.results && msg.results.length > 0 && (
                      <div className="mt-4 space-y-3">
                        <p className="text-sm font-medium text-dark-600 flex items-center gap-2">
                          <span>🏠</span>
                          Found {msg.results.length} propert{msg.results.length === 1 ? 'y' : 'ies'}:
                        </p>
                        <div className="grid gap-2">
                          {msg.results.map((prop) => (
                            <a
                              key={prop.id}
                              href={prop.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="block bg-white rounded-xl border border-light-200 p-4 hover:border-primary-300 hover:shadow-soft transition-all group"
                            >
                              <div className="flex items-start justify-between">
                                <div className="flex-1">
                                  <h4 className="font-semibold text-dark-800 group-hover:text-primary-600 transition-colors">
                                    {prop.title}
                                  </h4>
                                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mt-2">
                                    <span className="text-lg font-semibold text-primary-600">
                                      {prop.price.toLocaleString()} ETB
                                    </span>
                                    <span className="text-dark-400">•</span>
                                    <span className="text-sm text-dark-600 capitalize">
                                      {prop.category}
                                    </span>
                                    <span className="text-dark-400">•</span>
                                    <span className="text-sm text-dark-600">
                                      📍 {prop.subcity || prop.city}
                                    </span>
                                  </div>
                                  <div className="flex items-center gap-3 mt-1 text-sm text-dark-500">
                                    {prop.bedrooms && (
                                      <span>🛏️ {prop.bedrooms} beds</span>
                                    )}
                                    {prop.size && (
                                      <span>📐 {prop.size} m²</span>
                                    )}
                                  </div>
                                </div>
                                <div className="ml-4 text-primary-500 group-hover:translate-x-1 transition-transform">
                                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                                  </svg>
                                </div>
                              </div>
                            </a>
                          ))}
                        </div>
                      </div>
                    )}

                    <div className={`text-xs mt-1 ${msg.role === "user" ? "text-white/70 text-right" : "text-dark-400"}`}>
                      {msg.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </div>
                  </div>
                </div>
              ))}
              <div ref={messagesEndRef} />
            </div>

            {/* Quick Actions */}
            <div className="border-t border-light-200 p-4">
              <p className="text-sm text-dark-500 mb-3">Quick actions:</p>
              <div className="flex flex-wrap gap-2">
                {quickActions.map((action) => (
                  <button
                    key={action}
                    onClick={() => handleQuickAction(action)}
                    disabled={loading}
                    className="px-4 py-2 bg-light-100 hover:bg-white border border-light-200 rounded-full text-sm text-dark-700 transition-all hover:shadow-soft disabled:opacity-50"
                  >
                    {action}
                  </button>
                ))}
              </div>
            </div>

            {/* Input Area */}
            <div className="border-t border-light-200 p-4">
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  sendMessage(input);
                }}
                className="flex gap-3"
              >
                <input
                  type="text"
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  placeholder="Ask me anything about properties..."
                  disabled={loading}
                  className="flex-1 input"
                />
                <button
                  type="submit"
                  disabled={streaming || !input.trim()}
                  className="btn-primary px-6"
                >
                  {streaming ? (
                    <span className="flex items-center gap-2">
                      <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                      </svg>
                      Thinking...
                    </span>
                  ) : (
                    <span className="flex items-center gap-2">
                      Send
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
                      </svg>
                    </span>
                  )}
                </button>
              </form>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}