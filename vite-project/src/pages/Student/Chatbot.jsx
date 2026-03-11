import React, { useState, useEffect, useRef } from "react";
import ReactMarkdown from "react-markdown";
import "../../styles/Chatbot.css";
import { sendChatMessage, getChatHistory } from "../../api/chatbotApi";

import { FaPaperPlane } from "react-icons/fa";

const Chatbot = () => {
  const [messages, setMessages] = useState([
    {
      sender: "bot",
      text: "Hello! I am your AI placement assistant. Ask me about DSA, aptitude, interview rounds, or company preparation plans."
    }
  ]);

  const [isSending, setIsSending] = useState(false);

  const [input, setInput] = useState("");
  const chatEndRef = useRef(null);

  useEffect(() => {
    const loadHistory = async () => {
      try {
        const items = await getChatHistory();
        if (!items.length) {
          return;
        }

        const historyMessages = [];
        items.forEach((item) => {
          historyMessages.push({ sender: "user", text: item.query });
          historyMessages.push({ sender: "bot", text: item.response });
        });

        setMessages(historyMessages.length ? historyMessages : messages);
      } catch (error) {
        console.error("Failed to load chatbot history:", error);
      }
    };

    loadHistory();
  }, []);

  const sendMessage = async () => {
    const message = input.trim();
    if (!message || isSending) return;

    const userMessage = { sender: "user", text: message };
    setMessages((prev) => [...prev, userMessage]);
    setInput("");
    setIsSending(true);

    try {
      const response = await sendChatMessage(message);
      setMessages((prev) => [
        ...prev,
        { sender: "bot", text: response?.reply || "No response from bot." }
      ]);
    } catch (error) {
      const detail = error?.response?.data?.detail;
      setMessages((prev) => [
        ...prev,
        { sender: "bot", text: detail || "Failed to reach chatbot. Please try again." }
      ]);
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

      <div className="chat-header">
        <span>AI Career Assistant</span>
      </div>

      <div className="chat-body">
        {messages.map((msg, index) => (
          <div key={index} className={`chat-row ${msg.sender === "user" ? "user" : "bot"}`}>
            <div className={`chat-bubble ${msg.sender === "user" ? "user" : "bot"}`}>
              {msg.sender === "bot" ? <ReactMarkdown>{msg.text}</ReactMarkdown> : msg.text}
            </div>
          </div>
        ))}

        {isSending && (
          <div className="chat-row bot">
            <div className="chat-bubble bot chat-bubble-loading">
              <span className="typing-dot" />
              <span className="typing-dot" />
              <span className="typing-dot" />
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
  );
};

export default Chatbot;