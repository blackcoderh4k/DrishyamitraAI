import { useState, useRef, useEffect } from 'react';
import { Bot, Send, X, MessageSquare } from 'lucide-react';
import api from '../api';

export default function FloatingChat() {
    const [isOpen, setIsOpen] = useState(false);
    const [messages, setMessages] = useState([
        { role: 'bot', text: 'Hello! I am Drishyamitra Assistant. Ask me to find photos or send them to your contacts!' }
    ]);
    const [input, setInput] = useState('');
    const [loading, setLoading] = useState(false);
    // ✅ FIX: ref for auto-scrolling to the latest message
    const messagesEndRef = useRef(null);

    const toggleChat = () => setIsOpen(!isOpen);

    // ✅ FIX: Auto-scroll to bottom whenever messages change or chat opens
    useEffect(() => {
        if (isOpen && messagesEndRef.current) {
            messagesEndRef.current.scrollIntoView({ behavior: 'smooth' });
        }
    }, [messages, isOpen]);

    const sendMessage = async (e) => {
        e.preventDefault();
        if (!input.trim()) return;

        const userQuery = input.trim();
        setMessages(prev => [...prev, { role: 'user', text: userQuery }]);
        setInput('');
        setLoading(true);

        try {
            const { data } = await api.post('/chat/query', { query: userQuery });
            setMessages(prev => [...prev, { role: 'bot', text: data.message }]);
        } catch (err) {
            setMessages(prev => [...prev, { role: 'bot', text: err.response?.data?.message || 'Something went wrong. Please try again.' }]);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="fixed bottom-6 right-6 z-50 animate-fade-in-up" style={{ animationDelay: '300ms' }}>
            {/* Chat Window */}
            {isOpen && (
                <div className="absolute bottom-20 right-0 w-80 sm:w-96 glass-panel rounded-3xl shadow-[0_0_40px_rgba(0,0,0,0.5)] border border-slate-700 flex flex-col overflow-hidden transition-all duration-300 transform origin-bottom-right" style={{ height: '500px', maxHeight: '80vh' }}>
                    {/* Header */}
                    <div className="bg-slate-900/80 backdrop-blur-md border-b border-white/10 text-white p-4 flex justify-between items-center shrink-0">
                        <div className="flex items-center gap-3">
                            <div className="bg-indigo-500/20 p-2 rounded-xl backdrop-blur-sm shadow-[0_0_10px_rgba(99,102,241,0.3)]">
                                <Bot className="w-5 h-5 text-indigo-400" />
                            </div>
                            <div>
                                <h3 className="font-bold tracking-tight text-white">Drishyamitra AI</h3>
                                <p className="text-indigo-400 text-xs font-semibold">Online & Ready</p>
                            </div>
                        </div>
                        <button onClick={() => setIsOpen(false)} className="md:hidden text-slate-400 hover:text-white transition-colors bg-white/5 p-1.5 rounded-full hover:bg-white/10">
                            <X className="w-5 h-5" />
                        </button>
                    </div>

                    {/* Messages Area */}
                    <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-slate-950/50 relative hide-scrollbar">
                        {messages.length === 0 && (
                            <div className="absolute inset-0 flex flex-col items-center justify-center text-center p-6 bg-[radial-gradient(ellipse_at_center,rgba(99,102,241,0.05),transparent)]">
                                <Bot className="w-12 h-12 text-slate-700 mb-4" />
                                <p className="text-slate-400 text-sm font-medium">Ask me anything about your photos. For example:</p>
                                <p className="text-slate-500 text-xs mt-2 italic">"Show me photos of Raj"</p>
                            </div>
                        )}
                        {messages.map((msg, index) => (
                            <div key={index} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                                <div className={`max-w-[85%] rounded-2xl px-4 py-3 shadow-sm ${msg.role === 'user' ? 'bg-indigo-600 text-white rounded-br-sm shadow-[0_0_15px_rgba(99,102,241,0.3)]' : 'bg-slate-800/80 backdrop-blur-sm border border-white/5 text-slate-300 rounded-bl-sm'}`}>
                                    <p className="text-sm leading-relaxed">{msg.text}</p>
                                </div>
                            </div>
                        ))}
                        {loading && (
                            <div className="flex justify-start">
                                <div className="bg-slate-800/80 backdrop-blur-sm border border-white/5 text-slate-400 rounded-2xl rounded-bl-sm px-4 py-3 flex items-center gap-2">
                                    <span className="w-1.5 h-1.5 bg-indigo-400 rounded-full animate-bounce"></span>
                                    <span className="w-1.5 h-1.5 bg-indigo-400 rounded-full animate-bounce delay-75"></span>
                                    <span className="w-1.5 h-1.5 bg-indigo-400 rounded-full animate-bounce delay-150"></span>
                                    <span className="text-sm font-medium">Thinking...</span>
                                </div>
                            </div>
                        )}
                        {/* ✅ FIX: Scroll anchor — always visible at bottom of messages */}
                        <div ref={messagesEndRef} />
                    </div>

                    {/* Input Area */}
                    <div className="p-4 bg-slate-900/80 backdrop-blur-md border-t border-white/10 shrink-0">
                        <div className="flex items-center gap-2 bg-slate-950/50 border border-slate-700/50 rounded-2xl p-1 focus-within:ring-1 focus-within:ring-indigo-500/50 focus-within:border-indigo-500 transition-all">
                            <input
                                type="text"
                                value={input}
                                onChange={(e) => setInput(e.target.value)}
                                onKeyPress={(e) => { if (e.key === 'Enter') sendMessage(e); }}
                                placeholder="Ask about your library..."
                                className="flex-1 bg-transparent px-4 py-2 text-sm outline-none text-white placeholder:text-slate-500 font-medium"
                            />
                            <button
                                onClick={sendMessage}
                                disabled={loading || !input.trim()}
                                className="p-2.5 bg-indigo-600 text-white rounded-xl hover:bg-indigo-500 disabled:bg-slate-800 disabled:text-slate-600 transition-colors shadow-sm cursor-pointer"
                            >
                                <Send className="w-4 h-4" />
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Toggle Button */}
            <button
                onClick={() => setIsOpen(!isOpen)}
                className={`flex items-center justify-center w-14 h-14 rounded-full shadow-2xl transition-all duration-300 ${isOpen ? 'bg-slate-800 text-slate-400 rotate-90 hover:bg-slate-700 hover:text-white border border-slate-700' : 'bg-gradient-to-r from-cyan-500 to-indigo-600 text-white hover:scale-110 shadow-[0_0_20px_rgba(99,102,241,0.4)]'}`}
            >
                {isOpen ? <X className="w-6 h-6" /> : <MessageSquare className="w-6 h-6" />}
            </button>
        </div>
    );
}
