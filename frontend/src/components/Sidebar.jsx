import { NavLink, useNavigate, useLocation } from 'react-router-dom';
import { Camera, LayoutDashboard, Image as ImageIcon, Bot, LogOut, Settings, X, Smartphone, Download, Users, FileText } from 'lucide-react';

export default function Sidebar({ isOpen, setIsOpen }) {
    const navigate = useNavigate();

    const handleLogout = () => {
        localStorage.removeItem('token');
        navigate('/login');
    };

    const location = useLocation();

    const isActiveLink = (path) => {
        return location.pathname + location.search === path;
    };

    const mainNavItems = [
        { path: '/dashboard', icon: LayoutDashboard, label: 'Overview' },
        { path: '/gallery', icon: ImageIcon, label: 'All Photos' },
    ];

    const libraryItems = [
        { path: '/people', icon: Users, label: 'Persons' },
        { path: '/gallery?filter=screenshots', icon: Smartphone, label: 'Screenshots' },
        { path: '/gallery?filter=downloads', icon: Download, label: 'Downloads' },
        { path: '/gallery?filter=documents', icon: FileText, label: 'Documents' },
    ];

    return (
        <>
            {/* Mobile Overlay */}
            {isOpen && (
                <div
                    className="md:hidden fixed inset-0 z-40 bg-slate-950/80 backdrop-blur-sm transition-opacity"
                    onClick={() => setIsOpen(false)}
                />
            )}

            <aside className={`fixed inset-y-0 left-0 z-50 w-72 h-screen glass-panel bg-slate-950/80 text-slate-400 flex flex-col transform transition-transform duration-300 ease-in-out md:translate-x-0 border-r border-white/10 flex-shrink-0 shadow-2xl ${isOpen ? 'translate-x-0' : '-translate-x-full'}`}>
                {/* Logo */}
                <div className="h-20 flex items-center justify-between px-8 border-b border-white/5 shrink-0">
                    <div className="flex items-center gap-3 text-xl font-bold text-white tracking-tight group cursor-pointer">
                        <div className="p-2 bg-gradient-to-tr from-cyan-400 to-indigo-500 rounded-xl shadow-[0_0_15px_rgba(34,211,238,0.3)] group-hover:scale-105 transition-transform">
                            <Camera className="w-5 h-5 text-slate-950" />
                        </div>
                        Drishyamitra
                    </div>
                    <button onClick={() => setIsOpen(false)} className="md:hidden p-2 text-slate-500 hover:text-white transition-colors">
                        <X className="w-6 h-6" />
                    </button>
                </div>

                {/* Navigation */}
                <div className="flex-1 overflow-y-auto overflow-x-hidden flex flex-col">
                    <nav className="px-4 py-8 space-y-2 shrink-0">
                        <div className="px-4 text-xs font-bold text-slate-600 uppercase tracking-wider mb-4">Menu</div>
                        {mainNavItems.map((item) => (
                            <NavLink
                                key={item.path}
                                to={item.path}
                                onClick={() => setIsOpen && setIsOpen(false)}
                                className={() =>
                                    `flex items-center gap-4 px-4 py-3 rounded-xl font-medium transition-all duration-200 ${isActiveLink(item.path)
                                        ? 'bg-cyan-500/10 text-cyan-400 border border-cyan-500/20 shadow-[0_0_15px_rgba(34,211,238,0.15)]'
                                        : 'hover:bg-white/5 hover:text-white'
                                    }`
                                }
                            >
                                <item.icon className="w-5 h-5" />
                                {item.label}
                            </NavLink>
                        ))}
                    </nav>

                    <nav className="px-4 pb-8 space-y-2 shrink-0">
                        <div className="px-4 text-xs font-bold text-slate-600 uppercase tracking-wider mb-4">Library Views</div>
                        {libraryItems.map((item) => (
                            <NavLink
                                key={item.path}
                                to={item.path}
                                onClick={() => setIsOpen && setIsOpen(false)}
                                className={() =>
                                    `flex items-center gap-4 px-4 py-3 rounded-xl font-medium transition-all duration-200 ${isActiveLink(item.path)
                                        ? 'bg-indigo-500/10 text-indigo-400 border border-indigo-500/20'
                                        : 'hover:bg-white/5 hover:text-white text-slate-500'
                                    }`
                                }
                            >
                                <item.icon className="w-4 h-4" />
                                <span className="text-sm">{item.label}</span>
                            </NavLink>
                        ))}
                    </nav>
                </div>

                {/* Footer / Logout */}
                <div className="p-4 border-t border-white/5">
                    <button
                        onClick={handleLogout}
                        className="flex items-center gap-4 px-4 py-3 rounded-xl font-medium w-full text-slate-500 hover:bg-rose-500/10 hover:text-rose-400 transition-all duration-200 border border-transparent hover:border-rose-500/20"
                    >
                        <LogOut className="w-5 h-5" />
                        Sign Out
                    </button>
                </div>
            </aside>
        </>
    );
}
