import { Link } from 'react-router-dom';
import { Camera, Search, Bot, Send, ArrowRight, Sparkles, ShieldCheck, Zap } from 'lucide-react';
import { useState, useEffect } from 'react';

export default function Home() {
    const [scrolled, setScrolled] = useState(false);

    useEffect(() => {
        const handleScroll = () => {
            setScrolled(window.scrollY > 20);
        };
        window.addEventListener('scroll', handleScroll);
        return () => window.removeEventListener('scroll', handleScroll);
    }, []);

    return (
        <div className="min-h-screen bg-transparent text-slate-200 font-sans overflow-hidden">

            {/* Background Ambient Effects */}
            <div className="fixed inset-0 -z-10 bg-[radial-gradient(ellipse_80%_80%_at_50%_-20%,rgba(120,119,198,0.15),rgba(2,6,23,1))]"></div>
            <div className="fixed top-0 left-0 w-full h-full -z-20 bg-slate-950"></div>

            {/* Floating Orbs (Animations) */}
            <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] rounded-full bg-indigo-500/10 blur-[120px] mix-blend-screen animate-pulse" style={{ animationDuration: '8s' }}></div>
            <div className="absolute top-[20%] right-[-10%] w-[40%] h-[40%] rounded-full bg-fuchsia-500/10 blur-[120px] mix-blend-screen animate-pulse" style={{ animationDuration: '10s', animationDelay: '2s' }}></div>

            {/* Navbar */}
            <nav className={`fixed top-0 w-full z-50 transition-all duration-300 ${scrolled ? 'bg-slate-950/70 backdrop-blur-xl border-b border-white/5 py-4' : 'bg-transparent py-6'}`}>
                <div className="max-w-7xl mx-auto px-6 sm:px-10 flex justify-between items-center">
                    <div className="flex items-center gap-3 text-2xl font-black text-white tracking-tight group cursor-pointer">
                        <div className="p-2 bg-gradient-to-tr from-cyan-400 to-indigo-500 text-white rounded-xl shadow-lg shadow-indigo-500/20 group-hover:scale-105 transition-transform duration-300">
                            <Camera className="w-6 h-6" />
                        </div>
                        Drishyamitra<span className="text-cyan-400">.</span>
                    </div>
                    <div className="space-x-2 sm:space-x-6 flex items-center">
                        <Link to="/login" className="px-5 py-2.5 text-slate-300 font-semibold hover:text-cyan-400 transition-colors hidden sm:block">Login</Link>
                        <Link to="/login" className="group flex items-center gap-2 px-6 py-2.5 bg-white/10 text-white border border-white/10 rounded-full font-semibold hover:bg-white/20 hover:-translate-y-0.5 transition-all duration-300 backdrop-blur-md">
                            Get Started
                            <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                        </Link>
                    </div>
                </div>
            </nav>

            <main className="relative pt-40 pb-20">
                {/* Hero Section */}
                <div className="max-w-5xl mx-auto px-6 text-center">
                    <div className="inline-flex flex-col sm:flex-row items-center justify-center gap-2 mb-8 animate-fade-in-up">
                        <span className="px-4 py-1.5 rounded-full bg-indigo-500/10 border border-indigo-500/20 text-indigo-300 text-sm font-semibold tracking-wide flex items-center gap-2">
                            <Sparkles className="w-4 h-4" /> AI-Powered Gallery
                        </span>
                    </div>

                    <h1 className="text-5xl sm:text-7xl font-extrabold text-white leading-[1.1] tracking-tight mb-8 animate-fade-in-up" style={{ animationDelay: '100ms' }}>
                        Your memories, <br className="hidden sm:block" />
                        organized by <span className="bg-gradient-to-r from-cyan-400 via-indigo-400 to-fuchsia-500 bg-clip-text text-transparent animate-glow">intelligence</span>.
                    </h1>

                    <p className="text-lg sm:text-2xl text-slate-400 mb-12 max-w-3xl mx-auto leading-relaxed font-light animate-fade-in-up" style={{ animationDelay: '200ms' }}>
                        Upload your chaos. Let our advanced facial recognition and natural language processing curate, search, and deliver your photos instantly.
                    </p>

                    <div className="flex flex-col sm:flex-row gap-4 justify-center items-center animate-fade-in-up" style={{ animationDelay: '300ms' }}>
                        <Link to="/login" className="w-full sm:w-auto px-8 py-4 bg-gradient-to-r from-cyan-500 to-indigo-600 text-white rounded-2xl font-bold text-lg shadow-[0_0_20px_rgba(99,102,241,0.4)] hover:shadow-[0_0_30px_rgba(99,102,241,0.6)] hover:-translate-y-1 transition duration-300 flex items-center justify-center gap-2">
                            Start Organizing Free <ArrowRight className="w-5 h-5" />
                        </Link>
                        <button className="w-full sm:w-auto px-8 py-4 glass-panel text-white rounded-2xl font-bold text-lg hover:bg-white/10 hover:-translate-y-1 transition duration-300 flex items-center justify-center gap-2">
                            View Demo
                        </button>
                    </div>

                    {/* Trust indicators */}
                    <div className="mt-16 pt-10 border-t border-white/10 flex flex-wrap justify-center gap-8 text-slate-400 text-sm font-medium animate-fade-in-up" style={{ animationDelay: '400ms' }}>
                        <div className="flex items-center gap-2"><ShieldCheck className="w-5 h-5 text-emerald-400" /> Privacy First</div>
                        <div className="flex items-center gap-2"><Zap className="w-5 h-5 text-amber-400" /> Lightning Fast Search</div>
                        <div className="flex items-center gap-2"><Bot className="w-5 h-5 text-cyan-400" /> Llama 3.3 Powered</div>
                    </div>
                </div>

                {/* Features Grid */}
                <div className="max-w-7xl mx-auto px-6 mt-32 relative z-10">
                    <div className="text-center mb-16">
                        <h2 className="text-3xl sm:text-4xl font-bold text-white mb-4">Everything you need</h2>
                        <p className="text-slate-400 text-lg">Designed to replace manual tagging forever.</p>
                    </div>

                    <div className="grid md:grid-cols-3 gap-8">
                        {/* Feature 1 */}
                        <div className="group p-8 glass-panel rounded-3xl hover:bg-slate-800/50 hover:border-cyan-500/30 transition-all duration-300 hover:-translate-y-2">
                            <div className="w-14 h-14 bg-cyan-500/10 border border-cyan-500/20 rounded-2xl flex items-center justify-center mb-6 group-hover:scale-110 group-hover:bg-cyan-500/20 transition-all duration-300">
                                <Search className="w-7 h-7 text-cyan-400" />
                            </div>
                            <h3 className="text-2xl font-bold mb-3 text-white">Conversational Search</h3>
                            <p className="text-slate-400 leading-relaxed font-medium">"Show me photos of Mom from Diwali." Just type what you're looking for, and our NLP engine handles the rest.</p>
                        </div>

                        {/* Feature 2 */}
                        <div className="group p-8 glass-panel rounded-3xl hover:bg-slate-800/50 hover:border-indigo-500/30 transition-all duration-300 hover:-translate-y-2 relative overflow-hidden">
                            <div className="absolute top-0 right-0 w-32 h-32 bg-indigo-500/10 rounded-bl-full -z-10 group-hover:scale-150 transition-transform duration-500"></div>
                            <div className="w-14 h-14 bg-indigo-500/10 border border-indigo-500/20 rounded-2xl flex items-center justify-center mb-6 group-hover:scale-110 group-hover:bg-indigo-500/20 transition-all duration-300">
                                <Camera className="w-7 h-7 text-indigo-400" />
                            </div>
                            <h3 className="text-2xl font-bold mb-3 text-white">Deep Face Analysis</h3>
                            <p className="text-slate-400 leading-relaxed font-medium">Upload an album and watch as RetinaFace automatically detects, maps, and groups individuals natively.</p>
                        </div>

                        {/* Feature 3 */}
                        <div className="group p-8 glass-panel rounded-3xl hover:bg-slate-800/50 hover:border-fuchsia-500/30 transition-all duration-300 hover:-translate-y-2">
                            <div className="w-14 h-14 bg-fuchsia-500/10 border border-fuchsia-500/20 rounded-2xl flex items-center justify-center mb-6 group-hover:scale-110 group-hover:bg-fuchsia-500/20 transition-all duration-300">
                                <Send className="w-7 h-7 text-fuchsia-400" />
                            </div>
                            <h3 className="text-2xl font-bold mb-3 text-white">Smart Distribution</h3>
                            <p className="text-slate-400 leading-relaxed font-medium">"Send these photos to John on WhatsApp." Distribute event memories securely via email or social platforms.</p>
                        </div>
                    </div>
                </div>
            </main>
        </div>
    );
}
