import { useState, useEffect, useRef } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Upload, Plus, Trash2, Download, Info, X, Loader2, Camera, Calendar, HardDrive, Maximize } from 'lucide-react';
import api from '../api';

export default function Gallery() {
    const [searchParams] = useSearchParams();
    const filterParam = searchParams.get('filter');

    const [photos, setPhotos] = useState([]);
    const [uploading, setUploading] = useState(false);
    const [selectedMetadata, setSelectedMetadata] = useState(null);
    const [isLoadingMetadata, setIsLoadingMetadata] = useState(false);
    const fileInputRef = useRef(null);

    useEffect(() => {
        fetchPhotos();
    }, []);

    const fetchPhotos = async () => {
        try {
            const { data } = await api.get('/photos/');
            setPhotos(data);
        } catch (err) {
            console.error(err);
        }
    };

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
            fetchPhotos(); // Refresh gallery
            alert('Upload complete!');
        } catch (err) {
            alert('Upload failed');
        } finally {
            setUploading(false);
            if (fileInputRef.current) fileInputRef.current.value = '';
        }
    };

    const handleDelete = async (photoId) => {
        if (!window.confirm('Are you sure you want to permanently delete this photo?')) return;

        try {
            await api.delete(`/photos/${photoId}`);
            setPhotos(photos.filter(p => p.id !== photoId));
        } catch (err) {
            alert('Failed to delete photo. Please try again.');
        }
    };

    const handleDownload = async (photo) => {
        const url = `/api/photos/${photo.filename}`;
        try {
            const response = await fetch(url);
            const blob = await response.blob();
            const blobUrl = window.URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = blobUrl;
            a.download = photo.filename; // Force download
            document.body.appendChild(a);
            a.click();
            a.remove();
            window.URL.revokeObjectURL(blobUrl);
        } catch (err) {
            console.error('Download failed', err);
            alert('Failed to download photo.');
            alert('Failed to download photo.');
        }
    };

    const handleInfoClick = async (photo) => {
        setIsLoadingMetadata(true);
        setSelectedMetadata({ photo, loading: true });
        try {
            const { data } = await api.get(`/photos/${photo.id}/metadata`);
            setSelectedMetadata({ photo, data, loading: false });
        } catch (err) {
            alert('Failed to load image detailing.');
            setSelectedMetadata(null);
        } finally {
            setIsLoadingMetadata(false);
        }
    };

    const formatFileName = (rawName) => {
        return rawName.includes('_') ? rawName.substring(rawName.indexOf('_') + 1) : rawName;
    };

    const filteredPhotos = photos.filter((photo) => {
        if (!filterParam) return true;

        // Ensure strictly typed numeric conversion on face counting payloads
        if (filterParam === 'persons') {
            return Number(photo.face_count) > 0;
        }

        return photo.category === filterParam;
    });

    const getFilterTitle = () => {
        if (!filterParam) return "Photo Gallery";
        return filterParam.charAt(0).toUpperCase() + filterParam.slice(1);
    };

    return (
        <div className="p-4 md:p-8 max-w-7xl mx-auto space-y-8 animate-fade-in-up">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-8">
                <div>
                    <h1 className="text-3xl md:text-4xl font-extrabold text-white tracking-tight">{getFilterTitle()}</h1>
                    <p className="text-slate-400 mt-2 text-base md:text-lg">
                        {filterParam ? `Viewing specifically matched ${filterParam}.` : "Your entire library of processed smart images."}
                    </p>
                </div>
                <div className="flex flex-wrap gap-4 items-center">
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
                        <Upload className={`w-5 h-5 ${uploading ? 'animate-bounce' : ''}`} />
                        {uploading ? 'Uploading...' : 'Upload Photos'}
                    </button>
                </div>
            </div>

            {filteredPhotos.length === 0 ? (
                <div className="text-center py-20 glass-panel rounded-3xl border border-dashed border-slate-700">
                    <p className="text-slate-400 font-medium text-lg">
                        {photos.length === 0
                            ? "No photos yet. Upload some images to get started!"
                            : `No photos found in the '${filterParam}' category.`}
                    </p>
                </div>
            ) : (
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-6">
                    {filteredPhotos.map(photo => (
                        <div key={photo.id} className="group relative aspect-square glass-panel p-0 rounded-3xl overflow-hidden shadow-lg border border-white/5 hover:border-cyan-500/30 transition-all duration-300">
                            <img
                                src={`/api/photos/${photo.filename}`}
                                alt={photo.event_name || 'Uploaded photo'}
                                className="absolute inset-0 w-full h-full object-cover transition-transform duration-500 group-hover:scale-110"
                            />
                            <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-900/40 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300">
                                <div className="absolute bottom-0 left-0 right-0 p-5">
                                    <span className="text-white text-sm font-semibold truncate block drop-shadow-md">
                                        {photo.event_name || formatFileName(photo.filename)}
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

            {/* Contextual Metadata Modal */}
            {selectedMetadata && (
                <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
                    <div className="absolute inset-0 bg-slate-950/80 backdrop-blur-sm transition-opacity" onClick={() => setSelectedMetadata(null)}></div>
                    <div className="relative glass-panel rounded-3xl shadow-[0_0_50px_rgba(0,0,0,0.5)] border-slate-700 w-full max-w-lg overflow-hidden transform transition-all animate-fade-in-up">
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
                                    <p className="text-slate-400 font-medium">Extracting metadata framework...</p>
                                </div>
                            ) : selectedMetadata.data ? (
                                <div className="space-y-6">
                                    <div>
                                        <label className="text-xs font-bold text-slate-500 uppercase tracking-wider block mb-1">Original Upload Name</label>
                                        <div className="text-lg font-semibold text-white truncate">{selectedMetadata.data.original_filename}</div>
                                    </div>

                                    <div className="grid grid-cols-2 gap-4">
                                        <div className="flex items-center gap-3 p-3 bg-slate-900/50 rounded-2xl border border-slate-800">
                                            <HardDrive className="w-5 h-5 text-indigo-400" />
                                            <div>
                                                <div className="text-xs text-slate-500 font-semibold mb-0.5">Size</div>
                                                <div className="font-medium text-slate-300">{selectedMetadata.data.filesize} ({selectedMetadata.data.format})</div>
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
                                        <div className="flex items-center gap-3 p-3 bg-slate-900/50 rounded-2xl border border-slate-800 col-span-2">
                                            <Camera className="w-5 h-5 text-amber-400" />
                                            <div>
                                                <div className="text-xs text-slate-500 font-semibold mb-0.5">Camera Model</div>
                                                <div className="font-medium text-slate-300 truncate">{selectedMetadata.data.camera}</div>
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
