import { useState } from 'react';
import { Menu } from 'lucide-react';
import Sidebar from './Sidebar';
import FloatingChat from './FloatingChat';

export default function Layout({ children }) {
    const [isSidebarOpen, setIsSidebarOpen] = useState(false);

    return (
        <div className="flex min-h-screen bg-slate-950 text-slate-300 selection:bg-cyan-500 selection:text-white">
            {/* Mobile Header Menu */}
            <div className="md:hidden fixed top-0 w-full z-30 glass-panel border-b border-slate-800 px-4 items-center flex h-16 shadow-lg">
                <button onClick={() => setIsSidebarOpen(true)} className="p-2 rounded-xl text-slate-400 hover:bg-slate-800 hover:text-cyan-400 transition-colors">
                    <Menu className="w-6 h-6" />
                </button>
                <div className="ml-2 font-bold text-white text-lg">Drishyamitra</div>
            </div>

            <Sidebar isOpen={isSidebarOpen} setIsOpen={setIsSidebarOpen} />
            <main className="flex-1 ml-0 md:ml-72 pt-16 md:pt-0 min-h-screen relative overflow-x-hidden">
                {children}
            </main>
            <FloatingChat />
        </div>
    );
}
