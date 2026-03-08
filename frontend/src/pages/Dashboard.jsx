import { Link, useNavigate } from 'react-router-dom';
import { useRef, useState, useEffect } from 'react';
import { Image as ImageIcon, Folders, Bot, Users, ArrowRight, Sparkles, UploadCloud, Loader2 } from 'lucide-react';
import api from '../api';

export default function Dashboard() {
    const fileInputRef = useRef(null);
    const navigate = useNavigate();
    const [uploading, setUploading] = useState(false);
    const [isAnalyzing, setIsAnalyzing] = useState(false);
    const [stats, setStats] = useState(null);

    useEffect(() => {
        const fetchStats = async () => {
            try {
                const { data } = await api.get('/photos/dashboard_stats');
                setStats(data);
            } catch (err) {
                console.error("Failed to fetch dashboard stats", err);
            }
        };
        fetchStats();
    }, []);

    const handleUploadClick = () => {
        fileInputRef.current?.click();
    };

    const handleFileChange = async (e) => {
        const files = Array.from(e.target.files);
        if (files.length === 0) return;

        const eventName = window.prompt(`Enter an album/event name for these ${files.length} photo(s) (optional):`);

        setUploading(true);
        try {
            for (const file of files) {
                const formData = new FormData();
                formData.append('file', file);
                if (eventName) {
                    formData.append('event_name', eventName);
                }
                await api.post('/photos/upload', formData, {
                    headers: { 'Content-Type': 'multipart/form-data' }
                });
            }
            alert('Upload complete! 📸');
            navigate('/gallery');
        } catch (err) {
            alert('Upload failed. Please check your network connection.');
        } finally {
            setUploading(false);
            if (fileInputRef.current) fileInputRef.current.value = '';
        }
    };

    const handleAnalyzeAll = async () => {
        setIsAnalyzing(true);
        try {
            const { data } = await api.post('/photos/analyze_all');
            alert(`AI Analysis queued for ${data.count} photos!`);
        } catch (err) {
            console.error(err);
            alert('Failed to start AI analysis.');
        } finally {
            setIsAnalyzing(false);
        }
    };

    return (
        <div className="p-4 md:p-8 max-w-7xl mx-auto space-y-8 md:space-y-12 animate-fade-in-up">
            {/* Header Section */}
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
                <div>
                    <h1 className="text-3xl md:text-4xl font-extrabold text-white tracking-tight">Overview</h1>
                    <p className="text-slate-400 mt-2 text-base md:text-lg">Welcome back. Here's what's happening in your smart gallery.</p>
                </div>
                <div className="flex flex-wrap items-center gap-4">
                    <button
                        onClick={handleAnalyzeAll}
                        disabled={isAnalyzing}
                        className={`flex items-center gap-2 px-6 py-3 font-semibold rounded-2xl shadow-sm border transition-all ${isAnalyzing ? 'bg-slate-800/50 text-slate-500 border-white/5 cursor-not-allowed' : 'glass-panel text-white hover:bg-white/10 hover:border-fuchsia-500/30'}`}
                    >
                        {isAnalyzing ? <Loader2 className="w-5 h-5 text-fuchsia-400 animate-spin" /> : <Sparkles className="w-5 h-5 text-fuchsia-400" />}
                        {isAnalyzing ? 'Analyzing...' : 'AI Analysis'}
                    </button>

                    <input
                        type="file"
                        accept="image/*"
                        multiple
                        ref={fileInputRef}
                        onChange={handleFileChange}
                        className="hidden"
                    />

                    <button
                        onClick={handleUploadClick}
                        disabled={uploading}
                        className={`flex items-center gap-2 px-6 py-3 text-white font-semibold rounded-2xl shadow-[0_0_15px_rgba(34,211,238,0.3)] transition-all ${uploading ? 'bg-cyan-500/50 cursor-not-allowed' : 'bg-gradient-to-r from-cyan-500 to-indigo-500 hover:shadow-[0_0_25px_rgba(34,211,238,0.5)] hover:-translate-y-0.5'}`}
                    >
                        <UploadCloud className={`w-5 h-5 ${uploading ? 'animate-bounce' : ''}`} />
                        {uploading ? 'Uploading...' : 'Upload Photos'}
                    </button>
                </div>
            </div>

            {/* Premium Stats Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                <StatCard
                    title="Total Photos"
                    value={stats ? stats.total_photos : <Loader2 className="w-6 h-6 animate-spin text-cyan-400" />}
                    icon={ImageIcon}
                    color="text-cyan-400"
                    bg="bg-cyan-500/10 border border-cyan-500/20"
                    trend={stats ? "All time" : null}
                />
                <StatCard
                    title="Recognized Faces"
                    value={stats ? stats.recognized_faces : <Loader2 className="w-6 h-6 animate-spin text-emerald-400" />}
                    icon={Users}
                    color="text-emerald-400"
                    bg="bg-emerald-500/10 border border-emerald-500/20"
                    trend={stats ? "Unique subjects" : null}
                />
                <StatCard
                    title="Smart Albums"
                    value={stats ? stats.smart_albums : <Loader2 className="w-6 h-6 animate-spin text-indigo-400" />}
                    icon={Folders}
                    color="text-indigo-400"
                    bg="bg-indigo-500/10 border border-indigo-500/20"
                />
                <StatCard
                    title="AI Processing"
                    value="Idle"
                    icon={Bot}
                    color="text-slate-400"
                    bg="bg-slate-800/50 border border-white/5"
                    trend="All tasks completed"
                />
            </div>

            {/* Recent Highlights Section */}
            <div>
                <div className="flex items-center justify-between mb-6">
                    <h2 className="text-2xl font-bold text-white">Recent Highlights</h2>
                    <Link to="/gallery" className="flex items-center gap-2 text-cyan-400 font-semibold hover:text-cyan-300 transition-colors">
                        View Gallery <ArrowRight className="w-4 h-4" />
                    </Link>
                </div>

                <div className="grid grid-cols-2 lg:grid-cols-4 gap-6">
                    {stats?.recent_highlights?.length > 0 ? (
                        stats.recent_highlights.map((photo, i) => (
                            <div key={photo.photo_id} onClick={() => navigate('/gallery')} className="group relative aspect-[4/5] rounded-3xl overflow-hidden cursor-pointer shadow-lg border border-white/10 hover:border-cyan-500/30 transition-all duration-300">
                                <img src={`/api/photos/${photo.filename}`} alt="Recent Highlight" className="absolute inset-0 w-full h-full object-cover transition-transform duration-500 group-hover:scale-110" />
                                <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-900/40 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300">
                                    <div className="absolute bottom-0 left-0 right-0 p-6">
                                        <div className="text-white font-medium mb-1 truncate">{photo.event_name || `Capture #${i + 1}`}</div>
                                        <div className="text-slate-300 text-sm flex items-center gap-2">
                                            <Users className="w-4 h-4 text-cyan-400" /> {photo.face_count} Faces detected
                                        </div>
                                    </div>
                                </div>
                            </div>
                        ))
                    ) : (
                        [1, 2, 3, 4].map((i) => (
                            <div key={i} className="group relative aspect-[4/5] rounded-3xl overflow-hidden shadow-sm bg-slate-900 animate-pulse border border-white/5">
                            </div>
                        ))
                    )}
                </div>
            </div>
        </div>
    );
}

function StatCard({ title, value, icon: Icon, color, bg, trend }) {
    return (
        <div className="glass-panel p-6 rounded-3xl hover:bg-slate-800/50 transition-colors group">
            <div className="flex items-start justify-between mb-4">
                <div className={`p-3 rounded-2xl ${bg} group-hover:scale-110 transition-transform`}>
                    <Icon className={`w-6 h-6 ${color}`} />
                </div>
            </div>
            <div>
                <div className="text-3xl font-bold text-white">{value}</div>
                <div className="text-sm font-semibold text-slate-400 mt-1">{title}</div>
                {trend && <div className="text-xs text-slate-500 mt-3 font-medium">{trend}</div>}
            </div>
        </div>
    );
}
