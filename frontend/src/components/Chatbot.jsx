import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { Coffee, MessageCircle, RotateCcw, Send, Sparkles, X } from "lucide-react";
import { api, formatRupees, resolveImageUrl } from "../services/api";

const STORAGE_KEY = "oceanbrew_chat_session_v1";

const WELCOME =
  "Hi! I'm Ocean Brew AI ☕ I can help with the live menu, prices, recommendations, opening hours, ordering and your own order status. What would you like to know?";

const DEFAULT_SUGGESTIONS = [
  "What coffees are available?",
  "What is the price of Cappuccino?",
  "Which coffee do you recommend?",
  "How do I place an order?",
];

function makeMessage(role, text, extra = {}) {
  return {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    role,
    text,
    ...extra,
  };
}

function loadSession() {
  try {
    const stored = sessionStorage.getItem(STORAGE_KEY);
    if (!stored) return null;
    const parsed = JSON.parse(stored);
    if (!Array.isArray(parsed) || parsed.length === 0) return null;
    return parsed.filter((message) => message && typeof message.text === "string");
  } catch {
    return null;
  }
}

export default function Chatbot() {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState(
    () =>
      loadSession() || [
        makeMessage("bot", WELCOME, { suggestions: DEFAULT_SUGGESTIONS }),
      ]
  );
  const [suggestions, setSuggestions] = useState(DEFAULT_SUGGESTIONS);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [aiEnabled, setAiEnabled] = useState(null);
  const bodyRef = useRef(null);
  const inputRef = useRef(null);

  useEffect(() => {
    api("/api/chatbot/config", { auth: false })
      .then((data) => setAiEnabled(Boolean(data.ai_enabled)))
      .catch(() => setAiEnabled(false));
  }, []);

  useEffect(() => {
    try {
      sessionStorage.setItem(STORAGE_KEY, JSON.stringify(messages.slice(-60)));
    } catch {
      // Storage can be unavailable in private mode; chat still works in memory.
    }
  }, [messages]);

  useEffect(() => {
    if (!open) return undefined;
    const handleKey = (event) => {
      if (event.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", handleKey);
    window.setTimeout(() => inputRef.current?.focus(), 80);
    return () => window.removeEventListener("keydown", handleKey);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const body = bodyRef.current;
    if (body) body.scrollTop = body.scrollHeight;
  }, [messages, sending, open]);

  const sendMessage = async (value) => {
    const text = String(value ?? input).trim();
    if (!text || sending) return;

    if (text.length > 500) {
      setMessages((current) => [
        ...current,
        makeMessage("bot", "Please keep your question under 500 characters.", {
          error: true,
        }),
      ]);
      return;
    }

    setInput("");
    setSending(true);
    setMessages((current) => [...current, makeMessage("user", text)]);

    try {
      const data = await api("/api/chatbot/message", {
        method: "POST",
        body: { message: text },
      });

      setMessages((current) => [
        ...current,
        makeMessage("bot", data.reply, {
          products: Array.isArray(data.products) ? data.products : [],
          source: data.source,
        }),
      ]);

      if (Array.isArray(data.suggestions) && data.suggestions.length) {
        setSuggestions(data.suggestions.slice(0, 4));
      }
    } catch (error) {
      setMessages((current) => [
        ...current,
        makeMessage(
          "bot",
          `Sorry — ${error.message || "I couldn't reach the shop assistant."} You can still browse the Menu page while I reconnect.`,
          { error: true }
        ),
      ]);
    } finally {
      setSending(false);
    }
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    sendMessage();
  };

  const startNewChat = () => {
    const welcome = makeMessage("bot", WELCOME, {
      suggestions: DEFAULT_SUGGESTIONS,
    });
    setMessages([welcome]);
    setSuggestions(DEFAULT_SUGGESTIONS);
    setInput("");
    sessionStorage.removeItem(STORAGE_KEY);
    inputRef.current?.focus();
  };

  const visibleMessages = messages.slice(-40);

  return (
    <>
      <button
        type="button"
        className={`chat-launcher${open ? " is-open" : ""}`}
        onClick={() => setOpen((value) => !value)}
        aria-label={open ? "Close Ocean Brew AI chat" : "Open Ocean Brew AI chat"}
        aria-expanded={open}
        aria-controls="ocean-brew-chat"
      >
        <span className="chat-launcher-icon">
          {open ? <X size={22} /> : <MessageCircle size={23} />}
        </span>
        <span className="chat-launcher-copy">
          <strong>Ocean Brew AI</strong>
          <small>Ask about the menu</small>
        </span>
        {!open && <span className="chat-launcher-dot" aria-hidden="true" />}
      </button>

      {open && (
        <section
          id="ocean-brew-chat"
          className="chat-panel"
          aria-label="Ocean Brew AI chat"
        >
          <header className="chat-header">
            <div className="chat-header-brand">
              <span className="chat-avatar" aria-hidden="true">
                <Coffee size={20} />
              </span>
              <div>
                <strong>Ocean Brew AI</strong>
                <span className="chat-status">
                  <span className="chat-status-dot" aria-hidden="true" />
                  {aiEnabled === null
                    ? "Connecting…"
                    : aiEnabled
                      ? "AI-assisted · live menu"
                      : "Live menu assistant"}
                </span>
              </div>
            </div>
            <div className="chat-header-actions">
              <button
                type="button"
                className="chat-icon-button"
                onClick={startNewChat}
                aria-label="Start a new chat"
                title="New chat"
              >
                <RotateCcw size={17} />
              </button>
              <button
                type="button"
                className="chat-icon-button"
                onClick={() => setOpen(false)}
                aria-label="Close chat"
                title="Close chat"
              >
                <X size={19} />
              </button>
            </div>
          </header>

          <div className="chat-body" ref={bodyRef} aria-live="polite">
            <div className="chat-intro">
              <Sparkles size={14} />
              <span>
                Answers use the shop's live menu and your own order data only.
              </span>
            </div>

            {visibleMessages.map((message) => (
              <div
                key={message.id}
                className={`chat-message chat-message-${message.role}${
                  message.error ? " is-error" : ""
                }`}
              >
                {message.role === "bot" && (
                  <span className="chat-mini-avatar" aria-hidden="true">
                    <Coffee size={14} />
                  </span>
                )}

                <div className="chat-message-content">
                  <div className="chat-bubble">
                    <p>{message.text}</p>
                  </div>

                  {message.role === "bot" &&
                    Array.isArray(message.products) &&
                    message.products.length > 0 && (
                      <div className="chat-products">
                        {message.products.slice(0, 6).map((product) => (
                          <Link
                            key={`${message.id}-${product.id}`}
                            to="/menu"
                            className="chat-product"
                            onClick={() => setOpen(false)}
                          >
                            <img
                              src={resolveImageUrl(product.image_url)}
                              alt=""
                              loading="lazy"
                            />
                            <span>
                              <strong>{product.name}</strong>
                              <small>
                                {formatRupees(product.price_paise)}
                                {product.is_available === false
                                  ? " · Out of stock"
                                  : ""}
                              </small>
                            </span>
                          </Link>
                        ))}
                      </div>
                    )}
                </div>
              </div>
            ))}

            {sending && (
              <div className="chat-message chat-message-bot">
                <span className="chat-mini-avatar" aria-hidden="true">
                  <Coffee size={14} />
                </span>
                <div className="chat-bubble chat-typing" aria-label="Ocean Brew AI is typing">
                  <span />
                  <span />
                  <span />
                </div>
              </div>
            )}

            {!sending && suggestions.length > 0 && (
              <div className="chat-suggestions" aria-label="Suggested questions">
                {suggestions.map((question) => (
                  <button
                    type="button"
                    key={question}
                    className="chat-suggestion"
                    onClick={() => sendMessage(question)}
                  >
                    {question}
                  </button>
                ))}
              </div>
            )}
          </div>

          <form className="chat-input-row" onSubmit={handleSubmit}>
            <input
              ref={inputRef}
              type="text"
              value={input}
              onChange={(event) => setInput(event.target.value)}
              placeholder="Ask about the menu…"
              aria-label="Your question for Ocean Brew AI"
              maxLength={500}
              autoComplete="off"
            />
            <button
              type="submit"
              className="chat-send"
              disabled={sending || !input.trim()}
              aria-label="Send question"
            >
              <Send size={18} />
            </button>
          </form>

          <p className="chat-footnote">
            Menu answers come from the shop database. Never share passwords here.
          </p>
        </section>
      )}
    </>
  );
}
