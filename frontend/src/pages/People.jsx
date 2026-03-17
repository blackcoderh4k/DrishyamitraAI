import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Users, Pencil, Check, X, Loader2, ChevronLeft } from 'lucide-react';
import api from '../api';

export default function People() {
    const [people, setPeople] = useState([]);
    const [loading, setLoading] = useState(true);
    const [editingId, setEditingId] = useState(null);
    const [editName, setEditName] = useState('');
    const navigate = useNavigate();

    useEffect(() => {
        fetchPeople();
    }, []);

    const fetchPeople = async () => {
        setLoading(true);
        try {
            const { data } = await api.get('/people/');
            setPeople(data);
        } catch (err) {
            console.error('Failed to fetch people', err);
        } finally {
            setLoading(false);
        }
    };

    const handleRename = async (personId) => {
        if (!editName.trim()) return;
        try {
            await api.patch(`/people/${personId}/rename`, { name: editName.trim() });
            setPeople(people.map(p => p.person_id === personId ? { ...p, name: editName.trim() } : p));
            setEditingId(null);
        } catch (err) {
            alert('Failed to rename person.');
        }
    };

    const startEdit = (person) => {
        setEditingId(person.person_id);
        setEditName(person.name);
    };

    const cancelEdit = () => {
        setEditingId(null);
        setEditName('');
    };

    return (
        <div className="p-4 md:p-8 max-w-7xl mx-auto space-y-8 animate-fade-in-up">
            {/* Header */}
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
                <div>
                    <h1 className="text-3xl md:text-4xl font-extrabold text-white tracking-tight">People</h1>
                    <p className="text-slate-400 mt-2 text-base md:text-lg">
                        Browse photos by the people who appear in them.
                    </p>
                </div>
            </div>

            {/* People Grid */}
            {loading ? (
                <div className="flex flex-col items-center justify-center py-24">
                    <Loader2 className="w-10 h-10 text-cyan-400 animate-spin mb-4" />
                    <p className="text-slate-500 font-medium">Detecting people...</p>
                </div>
            ) : people.length === 0 ? (
                <div className="text-center py-20 glass-panel rounded-3xl border border-dashed border-slate-700">
                    <Users className="w-12 h-12 text-slate-600 mx-auto mb-4" />
                    <p className="text-slate-400 font-medium text-lg">No people detected yet.</p>
                    <p className="text-slate-600 text-sm mt-2">Upload photos and run AI Analysis to detect faces.</p>
                </div>
            ) : (
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-6">
                    {people.map(person => (
                        <PersonCard
                            key={person.person_id}
                            person={person}
                            isEditing={editingId === person.person_id}
                            editName={editName}
                            setEditName={setEditName}
                            onStartEdit={() => startEdit(person)}
                            onSave={() => handleRename(person.person_id)}
                            onCancel={cancelEdit}
                            onClick={() => navigate(`/people/${person.person_id}`)}
                        />
                    ))}
                </div>
            )}
        </div>
    );
}

function PersonCard({ person, isEditing, editName, setEditName, onStartEdit, onSave, onCancel, onClick }) {
    return (
        <div
            className="group flex flex-col items-center gap-3 cursor-pointer"
            onClick={!isEditing ? onClick : undefined}
        >
            {/* Face circle */}
            <div
                className="relative w-28 h-28 rounded-full overflow-hidden border-2 border-white/10 group-hover:border-cyan-500/50 transition-all duration-300 shadow-lg"
            >
                {person.sample_photo ? (
                    <img
                        src={`/api/photos/${person.sample_photo}`}
                        alt={person.name}
                        className="w-full h-full object-cover object-top transition-transform duration-500 group-hover:scale-110"
                    />
                ) : (
                    <div className="w-full h-full bg-slate-800 flex items-center justify-center">
                        <Users className="w-10 h-10 text-slate-600" />
                    </div>
                )}
                {/* Photo count badge */}
                <div className="absolute bottom-0 left-0 right-0 bg-slate-950/70 text-center text-xs text-slate-300 py-1 font-semibold">
                    {person.photo_count} photo{person.photo_count !== 1 ? 's' : ''}
                </div>
            </div>

            {/* Name + edit */}
            <div className="flex items-center gap-1 w-full justify-center">
                {isEditing ? (
                    <>
                        <input
                            autoFocus
                            value={editName}
                            onChange={e => setEditName(e.target.value)}
                            onKeyDown={e => { if (e.key === 'Enter') onSave(); if (e.key === 'Escape') onCancel(); }}
                            className="bg-slate-800 border border-cyan-500/40 text-white text-sm rounded-lg px-2 py-1 w-24 focus:outline-none focus:ring-1 focus:ring-cyan-500"
                        />
                        <button onClick={onSave} className="text-cyan-400 hover:text-cyan-300 transition-colors"><Check className="w-4 h-4" /></button>
                        <button onClick={onCancel} className="text-slate-500 hover:text-rose-400 transition-colors"><X className="w-4 h-4" /></button>
                    </>
                ) : (
                    <>
                        <span className="text-sm font-semibold text-slate-300 truncate max-w-[100px]">{person.name}</span>
                        <button
                            onClick={e => { e.stopPropagation(); e.preventDefault(); onStartEdit(); }}
                            className="text-slate-600 hover:text-slate-300 transition-colors opacity-0 group-hover:opacity-100"
                        >
                            <Pencil className="w-3.5 h-3.5" />
                        </button>
                    </>
                )}
            </div>
        </div>
    );
}
