import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ChevronLeft, Download, Trash2, Info, Users, Loader2, X, Camera, Calendar, HardDrive, Maximize } from 'lucide-react';
import api from '../api';

export default function PersonPhotos() {
    const { personId } = useParams();
    const navigate = useNavigate();
    const [photos, setPhotos] = useState([]);
    const [personName, setPersonName] = useState('Person');
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [selectedMetadata, setSelectedMetadata] = useState(null);
    const [isLoadingMetadata, setIsLoadingMetadata] = useState(false);

    useEffect(() => {
        const fetchData = async () => {
            setLoading(true);
            setError(null);
            try {
                console.log(`[PersonPhotos] Fetching photos for person_id: ${personId}`);
                const [photosRes, peopleRes] = await Promise.all([
                    api.get(`/people/${personId}/photos`),
                    api.get('/people/')
                ]);
                console.log(`[PersonPhotos] Got ${photosRes.data.length} photos:`, photosRes.data);
                console.log('[PersonPhotos] All people:', peopleRes.data);
                setPhotos(photosRes.data);
                const person = peopleRes.data.find(p => String(p.person_id) === String(personId));
                if (person) {
                    setPersonName(person.name);
                } else {
                    console.warn(`[PersonPhotos] Person with id ${personId} not found in people list`);
                }
            } catch (err) {
                console.error('[PersonPhotos] Failed to load person data', err);
                setError(`Failed to load photos: ${err.response?.data?.message || err.message}`);
            } finally {
                setLoading(false);
            }
        };
        fetchData();
    }, [personId]);

    const handleDownload = async (photo) => {
        const url = `/api/photos/${photo.filename}`;
        try {
            const response = await fetch(url);
            const blob = await response.blob();
            const blobUrl = window.URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = blobUrl;
            a.download = photo.filename;
            document.body.appendChild(a);
            a.click();
            a.remove();
            window.URL.revokeObjectURL(blobUrl);
        } catch (err) {
            alert('Failed to download photo.');
        }
    };

    const handleDelete = async (photoId) => {
        if (!window.confirm('Are you sure you want to permanently delete this photo?')) return;
        try {
            await api.delete(`/photos/${photoId}`);
            setPhotos(photos.filter(p => p.id !== photoId));
        } catch (err) {
            alert('Failed to delete photo.');
        }
    };

    const handleInfoClick = async (photo) => {
        setIsLoadingMetadata(true);
        setSelectedMetadata({ photo, loading: true });
        try {
            const { data } = await api.get(`/photos/${photo.id}/metadata`);
            setSelectedMetadata({ photo, data, loading: false });
        } catch (err) {
            alert('Failed to load image details.');
            setSelectedMetadata(null);
        } finally {
            setIsLoadingMetadata(false);
        }
    };

    return (
        <div className="p-4 md:p-8 max-w-7xl mx-auto space-y-8 animate-fade-in-up">
            {/* Header */}
            <div className="flex items-center gap-4">
                <button
                    onClick={() => navigate('/people')}
                    className="p-3 glass-panel rounded-2xl text-slate-400 hover:text-white transition-colors"
                >
                    <ChevronLeft className="w-5 h-5" />
                </button>
                <div>
                    <h1 className="text-3xl md:text-4xl font-extrabold text-white tracking-tight">{personName}</h1>
                    <p className="text-slate-400 mt-1">
                        {loading ? 'Loading...' : `${photos.length} photo${photos.length !== 1 ? 's' : ''} with this person`}
                    </p>
                </div>
            </div>

            {/* Photos Grid */}
            {error && (
                <div className="p-4 rounded-2xl bg-rose-500/10 border border-rose-500/30 text-rose-400 text-sm font-medium">
                    {error}
                </div>
            )}
            {loading ? (
                <div className="flex flex-col items-center justify-center py-24">
                    <Loader2 className="w-10 h-10 text-cyan-400 animate-spin mb-4" />
                    <p className="text-slate-500 font-medium">Loading photos...</p>
                </div>
            ) : photos.length === 0 ? (
                <div className="text-center py-20 glass-panel rounded-3xl border border-dashed border-slate-700">
                    <p className="text-slate-400 font-medium text-lg">No photos found for this person.</p>
                    <p className="text-slate-600 text-sm mt-2">Person ID: {personId} — check browser console (F12) for details.</p>
                </div>
            ) : (
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-6">
                    {photos.map(photo => (
                        <div key={photo.id} className="group relative aspect-square glass-panel p-0 rounded-3xl overflow-hidden shadow-lg border border-white/5 hover:border-cyan-500/30 transition-all duration-300">
                            <img
                                src={`/api/photos/${photo.filename}`}
                                alt={photo.event_name || 'Photo'}
                                className="absolute inset-0 w-full h-full object-cover transition-transform duration-500 group-hover:scale-110"
                            />
                            <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-900/40 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300">
                                <div className="absolute bottom-0 left-0 right-0 p-5">
                                    <span className="text-white text-sm font-semibold truncate block drop-shadow-md">
                                        {photo.event_name || photo.filename.split('_').slice(1).join('_')}
                                    </span>
                                </div>
                                <div className="absolute top-0 right-0 p-4 flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity duration-300 z-10 translate-y-[-10px] group-hover:translate-y-0 text-white">
                                    <button onClick={() => handleInfoClick(photo)} className="p-2.5 bg-slate-900/60 hover:bg-cyan-500/80 backdrop-blur-md border border-white/10 rounded-full transition-all hover:scale-110 shadow-lg" title="Details">
                                        <Info className="w-4 h-4" />
                                    </button>
                                    <button onClick={() => handleDownload(photo)} className="p-2.5 bg-slate-900/60 hover:bg-indigo-500/80 backdrop-blur-md border border-white/10 rounded-full transition-all hover:scale-110 shadow-lg" title="Download">
                                        <Download className="w-4 h-4" />
                                    </button>
                                    <button onClick={() => handleDelete(photo.id)} className="p-2.5 bg-rose-500/80 hover:bg-rose-600 backdrop-blur-md border border-white/10 rounded-full transition-all hover:scale-110 shadow-lg" title="Delete">
                                        <Trash2 className="w-4 h-4" />
                                    </button>
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            )}

            {/* Metadata Modal */}
            {selectedMetadata && (
                <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
                    <div className="absolute inset-0 bg-slate-950/80 backdrop-blur-sm" onClick={() => setSelectedMetadata(null)} />
                    <div className="relative glass-panel rounded-3xl shadow-2xl border-slate-700 w-full max-w-lg overflow-hidden animate-fade-in-up">
                        <div className="px-6 py-4 border-b border-slate-800 flex justify-between items-center bg-slate-900/50">
                            <h3 className="text-xl font-bold text-white">Image Details</h3>
                            <button onClick={() => setSelectedMetadata(null)} className="p-2 text-slate-400 hover:bg-slate-800 hover:text-white rounded-full transition-colors">
                                <X className="w-5 h-5" />
                            </button>
                        </div>
                        <div className="p-6">
                            {selectedMetadata.loading ? (
                                <div className="flex flex-col items-center justify-center py-12">
                                    <Loader2 className="w-10 h-10 text-cyan-400 animate-spin mb-4" />
                                    <p className="text-slate-400 font-medium">Extracting metadata...</p>
                                </div>
                            ) : selectedMetadata.data ? (
                                <div className="space-y-4">
                                    <div>
                                        <label className="text-xs font-bold text-slate-500 uppercase tracking-wider block mb-1">Filename</label>
                                        <div className="text-lg font-semibold text-white truncate">{selectedMetadata.data.original_filename}</div>
                                    </div>
                                    <div className="grid grid-cols-2 gap-4">
                                        <div className="flex items-center gap-3 p-3 bg-slate-900/50 rounded-2xl border border-slate-800">
                                            <HardDrive className="w-5 h-5 text-indigo-400" />
                                            <div>
                                                <div className="text-xs text-slate-500 font-semibold mb-0.5">Size</div>
                                                <div className="font-medium text-slate-300">{selectedMetadata.data.filesize}</div>
                                            </div>
                                        </div>
                                        <div className="flex items-center gap-3 p-3 bg-slate-900/50 rounded-2xl border border-slate-800">
                                            <Maximize className="w-5 h-5 text-emerald-400" />
                                            <div>
                                                <div className="text-xs text-slate-500 font-semibold mb-0.5">Dimensions</div>
                                                <div className="font-medium text-slate-300">{selectedMetadata.data.dimensions}</div>
                                            </div>
                                        </div>
                                        <div className="flex items-center gap-3 p-3 bg-slate-900/50 rounded-2xl border border-slate-800 col-span-2">
                                            <Calendar className="w-5 h-5 text-rose-400" />
                                            <div>
                                                <div className="text-xs text-slate-500 font-semibold mb-0.5">Date Taken</div>
                                                <div className="font-medium text-slate-300">{selectedMetadata.data.date_taken}</div>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            ) : null}
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
