import React, { useState, useEffect, useRef } from "react";
import ReactMarkdown from "react-markdown";
import "../../styles/Chatbot.css";
import { sendChatMessage, getChatHistory } from "../../api/chatbotApi";

import { FaPaperPlane, FaPlus, FaPen, FaTrash, FaRobot, FaUser, FaClock } from "react-icons/fa";

const WELCOME_MESSAGE = {
  sender: "bot",
  text: "Hello! I am your AI placement assistant. Ask me about DSA, aptitude, interview rounds, or company preparation plans.",
};

const createConversation = (title = "New Chat") => ({
  id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
  title,
  messages: [WELCOME_MESSAGE],
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
});

const getStorageKey = () => {
  const userRaw = localStorage.getItem("user");
  if (!userRaw) {
    return "careeraxis_chat_sessions_guest";
  }

  try {
    const user = JSON.parse(userRaw);
    const identity = user?.id || user?.email || user?.name || "guest";
    return `careeraxis_chat_sessions_${identity}`;
  } catch (error) {
    return "careeraxis_chat_sessions_guest";
  }
};

const getActiveStorageKey = () => {
  const userRaw = localStorage.getItem("user");
  if (!userRaw) {
    return "careeraxis_active_chat_guest";
  }

  try {
    const user = JSON.parse(userRaw);
    const identity = user?.id || user?.email || user?.name || "guest";
    return `careeraxis_active_chat_${identity}`;
  } catch (error) {
    return "careeraxis_active_chat_guest";
  }
};

const generateChatTitle = (messageText) => {
  const text = (messageText || "").trim();
  if (!text) return "New Chat";
  return text.length > 36 ? `${text.slice(0, 36)}...` : text;
};

const formatChatTime = (isoString) => {
  if (!isoString) return "Now";
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return "Now";

  return date.toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
  });
};

const formatMessageTime = (isoString) => {
  if (!isoString) return "";
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return "";
  
  const today = new Date();
  const isToday = date.toDateString() === today.toDateString();
  
  if (isToday) {
    return date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  }
  
  return date.toLocaleDateString([], { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" });
};

const Chatbot = () => {
  const [conversations, setConversations] = useState([]);
  const [activeConversationId, setActiveConversationId] = useState(null);

  const [isSending, setIsSending] = useState(false);
  const [input, setInput] = useState("");
  const chatEndRef = useRef(null);

  const activeConversation = conversations.find((item) => item.id === activeConversationId);
  const messages = activeConversation?.messages || [];

  const updateConversation = (conversationId, updater) => {
    setConversations((prev) =>
      prev.map((conversation) => {
        if (conversation.id !== conversationId) {
          return conversation;
        }

        const updatedConversation = updater(conversation);
        return {
          ...updatedConversation,
          updatedAt: new Date().toISOString(),
        };
      })
    );
  };

  const createNewChat = () => {
    const newConversation = createConversation();
    setConversations((prev) => [newConversation, ...prev]);
    setActiveConversationId(newConversation.id);
    setInput("");
  };

  const clearCurrentChat = () => {
    if (!activeConversationId) return;

    updateConversation(activeConversationId, (conversation) => ({
      ...conversation,
      messages: [WELCOME_MESSAGE],
    }));
  };

  const renameChat = (conversationId) => {
    const target = conversations.find((conversation) => conversation.id === conversationId);
    if (!target) return;

    const nextTitle = window.prompt("Rename chat", target.title || "New Chat");
    if (!nextTitle || !nextTitle.trim()) return;

    updateConversation(conversationId, (conversation) => ({
      ...conversation,
      title: nextTitle.trim(),
    }));
  };

  const deleteConversation = (conversationId) => {
    const remaining = conversations.filter((conversation) => conversation.id !== conversationId);

    if (!remaining.length) {
      const starter = createConversation();
      setConversations([starter]);
      setActiveConversationId(starter.id);
      return;
    }

    setConversations(remaining);
    if (activeConversationId === conversationId) {
      setActiveConversationId(remaining[0].id);
    }
  };

  useEffect(() => {
    const storageKey = getStorageKey();
    const activeKey = getActiveStorageKey();

    const stored = localStorage.getItem(storageKey);
    const storedActive = localStorage.getItem(activeKey);

    if (stored) {
      try {
        const parsed = JSON.parse(stored);
        if (Array.isArray(parsed) && parsed.length > 0) {
          setConversations(parsed);
          const hasActive = parsed.some((item) => item.id === storedActive);
          setActiveConversationId(hasActive ? storedActive : parsed[0].id);
          return;
        }
      } catch (error) {
        console.error("Failed to parse local chat sessions:", error);
      }
    }

    const firstConversation = createConversation();
    setConversations([firstConversation]);
    setActiveConversationId(firstConversation.id);

    const loadHistory = async () => {
      try {
        const items = await getChatHistory();
        if (!items.length || stored) {
          return;
        }

        const historyMessages = [];
        items.forEach((item) => {
          historyMessages.push({ sender: "user", text: item.query });
          historyMessages.push({ sender: "bot", text: item.response });
        });

        if (!historyMessages.length) {
          return;
        }

        const imported = {
          ...firstConversation,
          title: "Imported Chat",
          messages: historyMessages,
        };
        setConversations([imported]);
        setActiveConversationId(imported.id);
      } catch (error) {
        console.error("Failed to load chatbot history:", error);
      }
    };

    loadHistory();
  }, []);

  useEffect(() => {
    if (!conversations.length) return;
    localStorage.setItem(getStorageKey(), JSON.stringify(conversations));
  }, [conversations]);

  useEffect(() => {
    if (!activeConversationId) return;
    localStorage.setItem(getActiveStorageKey(), activeConversationId);
  }, [activeConversationId]);

  const sendMessage = async () => {
    const message = input.trim();
    if (!message || isSending || !activeConversationId) return;

    const userMessage = {
      sender: "user",
      text: message,
      createdAt: new Date().toISOString(),
    };

    updateConversation(activeConversationId, (conversation) => {
      const userMessageCount = conversation.messages.filter((msg) => msg.sender === "user").length;
      const shouldSetTitle = !conversation.title || conversation.title === "New Chat";

      return {
        ...conversation,
        title: shouldSetTitle && userMessageCount === 0 ? generateChatTitle(message) : conversation.title,
        messages: [...conversation.messages, userMessage],
      };
    });

    setInput("");
    setIsSending(true);

    try {
      const response = await sendChatMessage(message);
      updateConversation(activeConversationId, (conversation) => ({
        ...conversation,
        messages: [
          ...conversation.messages,
          {
            sender: "bot",
            text: response?.reply || "No response from bot.",
            createdAt: new Date().toISOString(),
          },
        ],
      }));
    } catch (error) {
      const detail = error?.response?.data?.detail;
      updateConversation(activeConversationId, (conversation) => ({
        ...conversation,
        messages: [
          ...conversation.messages,
          {
            sender: "bot",
            text: detail || "Failed to reach chatbot. Please try again.",
            createdAt: new Date().toISOString(),
          },
        ],
      }));
    } finally {
      setIsSending(false);
    }
  };

  // Auto-scroll to bottom
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  return (
    <div className="chat-container">
      <aside className="chat-history-panel">
        <div className="history-top-bar">
          <button className="history-btn primary" onClick={createNewChat}>
            <FaPlus />
            <span>New Chat</span>
          </button>
        </div>

        <div className="history-list">
          {conversations.map((conversation) => (
            <div
              key={conversation.id}
              className={`history-item ${conversation.id === activeConversationId ? "active" : ""}`}
              onClick={() => setActiveConversationId(conversation.id)}
            >
              <div className="history-item-content">
                <div className="history-item-title" title={conversation.title}>
                  {conversation.title || "New Chat"}
                </div>
                <div className="history-item-meta">
                  <span>{conversation.messages?.length || 0} msgs</span>
                  <span>•</span>
                  <span>{formatChatTime(conversation.updatedAt)}</span>
                </div>
              </div>

              <div className="history-item-actions">
                <button
                  type="button"
                  className="icon-btn"
                  onClick={(event) => {
                    event.stopPropagation();
                    renameChat(conversation.id);
                  }}
                  title="Rename"
                >
                  <FaPen />
                </button>

                <button
                  type="button"
                  className="icon-btn danger"
                  onClick={(event) => {
                    event.stopPropagation();
                    deleteConversation(conversation.id);
                  }}
                  title="Delete"
                >
                  <FaTrash />
                </button>
              </div>
            </div>
          ))}
        </div>
      </aside>

      <div className="chat-main-panel">
        <div className="chat-header">
          <span>AI Career Assistant</span>
          <button className="history-btn" onClick={clearCurrentChat}>
            Clear Chat
          </button>
        </div>

        <div className="chat-body">
          {messages.map((msg, index) => (
            <div key={index} className={`chat-message ${msg.sender === "user" ? "user-msg" : "bot-msg"}`}>
              <div className="msg-avatar">
                {msg.sender === "bot" ? (
                  <div className="avatar bot-avatar"><FaRobot /></div>
                ) : (
                  <div className="avatar user-avatar"><FaUser /></div>
                )}
              </div>
              <div className="msg-content">
                <div className={`chat-bubble ${msg.sender === "user" ? "user" : "bot"}`}>
                  {msg.sender === "bot" ? <ReactMarkdown>{msg.text}</ReactMarkdown> : msg.text}
                </div>
                {msg.createdAt && (
                  <div className="msg-time">
                    <FaClock size={11} />
                    <span>{formatMessageTime(msg.createdAt)}</span>
                  </div>
                )}
              </div>
            </div>
          ))}

          {isSending && (
            <div className="chat-message bot-msg">
              <div className="msg-avatar">
                <div className="avatar bot-avatar"><FaRobot /></div>
              </div>
              <div className="msg-content">
                <div className="chat-bubble bot chat-bubble-loading">
                  <span className="typing-dot" />
                  <span className="typing-dot" />
                  <span className="typing-dot" />
                </div>
              </div>
            </div>
          )}

          <div ref={chatEndRef}></div>
        </div>

        <div className="chat-input-box">
          <input
            type="text"
            placeholder="Type your message..."
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && sendMessage()}
            disabled={isSending}
          />
          <button onClick={sendMessage} disabled={isSending}>
            <FaPaperPlane />
          </button>
        </div>
      </div>
    </div>
  );
};

export default Chatbot;