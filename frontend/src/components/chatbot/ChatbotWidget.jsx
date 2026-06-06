import { useState, useRef, useEffect } from "react";
import { sendChatMessage } from "../../api/chatbot.api";
import chatbotLogo from "../../assets/chat-bot.png?url";

export default function ChatbotWidget() {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState([
    { 
      role: "bot", 
      text: "Bonjour ! Je suis l'assistant PharmaConnect. Comment puis-je vous aider ?",
      timestamp: new Date()
    }
  ]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [sessionId] = useState(() => `session_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`);
  const messagesEndRef = useRef(null);

  // Auto-scroll to bottom
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const send = async () => {
    if (!input.trim()) return;

    const userMessage = input.trim();
    setInput("");
    
    // Add user message immediately
    setMessages(m => [...m, { role: "user", text: userMessage, timestamp: new Date() }]);
    setLoading(true);

    try {
      const response = await sendChatMessage(userMessage, sessionId);
      
      if (response.success) {
        setMessages(m => [...m, { 
          role: "bot", 
          text: response.message,
          timestamp: new Date()
        }]);
      } else {
        setMessages(m => [...m, { 
          role: "bot", 
          text: response.message || "Désolé, une erreur s'est produite.",
          timestamp: new Date(),
          error: true
        }]);
      }
    } catch (error) {
      console.error("Chat error:", error);
      setMessages(m => [...m, { 
        role: "bot", 
        text: "Désolé, je n'arrive pas à me connecter. Veuillez réessayer.",
        timestamp: new Date(),
        error: true
      }]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      {/* Bubble */}
      <button onClick={() => setOpen(!open)}
        className="fixed bottom-6 right-6 w-16 h-16 rounded-full shadow-lg flex items-center justify-center z-50 transition-all hover:scale-110 overflow-hidden"
        style={{background:'linear-gradient(135deg,#5ec4a8,#3b82f6)',boxShadow:'0 8px 24px rgba(59,130,246,0.4)'}}>
        {open
          ? <svg className="w-6 h-6 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12"/></svg>
          : <img src={chatbotLogo} alt="ChatBot" className="w-12 h-12 object-contain" style={{filter: 'drop-shadow(0 0 0px rgba(0,0,0,0.1))'}} />
        }
      </button>

      {/* Panel */}
      {open && (
        <div className="fixed bottom-24 right-6 w-80 bg-white rounded-3xl shadow-2xl z-50 flex flex-col overflow-hidden"
          style={{height:'400px', boxShadow:'0 20px 60px rgba(0,0,0,0.15)'}}>
          {/* Header */}
          <div className="px-5 py-4 text-white" style={{background:'linear-gradient(135deg,#3b82f6,#5ec4a8)'}}>
            <div className="flex items-center gap-3">
              <img src={chatbotLogo} alt="PharmaConnect Logo" className="w-10 h-10 rounded-lg object-contain" />
              <div>
                <p className="font-semibold text-sm">PharmaConnect</p>
                <p className="text-xs text-blue-100">Assistant pharmaceutique</p>
              </div>
            </div>
          </div>

          {/* Messages */}
          <div className="flex-1 overflow-y-auto p-4 space-y-3">
            {messages.map((m, i) => (
              <div key={i} className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}>
                <div className={`max-w-[80%] px-3.5 py-2.5 rounded-2xl text-sm ${
                  m.role === "user"
                    ? "text-white rounded-br-sm"
                    : `${m.error ? "bg-red-100 text-red-800" : "bg-gray-100 text-gray-800"} rounded-bl-sm`
                }`} style={m.role === "user" ? {background:'#3b82f6'} : {}}>
                  {m.text}
                </div>
              </div>
            ))}
            {loading && (
              <div className="flex justify-start">
                <div className="px-3.5 py-2.5 rounded-2xl bg-gray-100 text-gray-800 rounded-bl-sm">
                  <div className="flex gap-1">
                    <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce"></div>
                    <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{animationDelay: "0.1s"}}></div>
                    <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{animationDelay: "0.2s"}}></div>
                  </div>
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* Input */}
          <div className="p-3 border-t border-gray-100">
            <div className="flex gap-2">
              <input 
                value={input} 
                onChange={e => setInput(e.target.value)}
                onKeyDown={e => e.key === "Enter" && !loading && send()}
                disabled={loading}
                className="flex-1 text-sm bg-gray-50 border border-gray-200 rounded-2xl px-4 py-2.5 outline-none focus:border-blue-300 transition-colors disabled:opacity-50"
                placeholder="Posez votre question..."/>
              <button 
                onClick={send}
                disabled={loading || !input.trim()}
                className="w-10 h-10 rounded-2xl flex items-center justify-center text-white transition-all hover:scale-105 flex-shrink-0 disabled:opacity-50 disabled:cursor-not-allowed"
                style={{background:'#3b82f6'}}>
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8"/></svg>
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
