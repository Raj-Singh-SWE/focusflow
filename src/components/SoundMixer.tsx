import React from 'react';
import { Wind, Mountain, CloudRain, Play, Pause } from 'lucide-react';
import { useStudioStore, type NoiseTrackId } from '@/core/store';

const SOUND_CARDS: Array<{
    id: NoiseTrackId;
    title: string;
    subtitle: string;
    icon: React.ComponentType<{ className?: string }>;
    badgeClass: string;
}> = [
    {
        id: 'white',
        title: 'White Noise',
        subtitle: 'High frequency block',
        icon: Wind,
        badgeClass: 'bg-sky-500/10 border-sky-500/20 text-sky-400',
    },
    {
        id: 'brown',
        title: 'Brown Noise',
        subtitle: 'Deep bass rumble',
        icon: Mountain,
        badgeClass: 'bg-amber-500/10 border-amber-500/20 text-amber-400',
    },
    {
        id: 'rain',
        title: 'Soft Rain',
        subtitle: 'Filtered noise drops',
        icon: CloudRain,
        badgeClass: 'bg-indigo-500/10 border-indigo-500/20 text-indigo-400',
    },
];

export const SoundMixer: React.FC = () => {
    const sounds = useStudioStore((s) => s.sounds);
    const toggleSound = useStudioStore((s) => s.toggleSound);
    const setSoundVolume = useStudioStore((s) => s.setSoundVolume);

    return (
        <section className="max-w-4xl mx-auto space-y-6">
            <div className="glass-card p-6 rounded-3xl space-y-2">
                <h2 className="text-xl font-bold text-white">Ambient Soundscapes</h2>
                <p className="text-xs text-slate-400">
                    Zero external downloads. Synthesized locally using Web Audio API for offline ambient focus background.
                </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                {SOUND_CARDS.map(({ id, title, subtitle, icon: Icon, badgeClass }) => {
                    const { playing, volume } = sounds[id];
                    return (
                        <div key={id} className="glass-card p-5 rounded-2xl space-y-4 border border-slate-800">
                            <div className="flex items-center justify-between">
                                <div className="flex items-center gap-3">
                                    <div className={`w-10 h-10 rounded-xl border flex items-center justify-center ${badgeClass}`}>
                                        <Icon className="w-5 h-5" />
                                    </div>
                                    <div>
                                        <h3 className="font-semibold text-sm text-slate-200">{title}</h3>
                                        <p className="text-[11px] text-slate-400">{subtitle}</p>
                                    </div>
                                </div>

                                <button
                                    type="button"
                                    aria-label={playing ? `Pause ${title}` : `Play ${title}`}
                                    onClick={() => toggleSound(id)}
                                    className={`w-9 h-9 rounded-xl border flex items-center justify-center transition cursor-pointer ${
                                        playing
                                            ? 'bg-brand-600 border-brand-500 text-white'
                                            : 'bg-slate-800 border-slate-700 text-slate-400 hover:text-white'
                                    }`}
                                >
                                    {playing ? (
                                        <Pause className="w-3.5 h-3.5 fill-current" />
                                    ) : (
                                        <Play className="w-3.5 h-3.5 fill-current" />
                                    )}
                                </button>
                            </div>

                            <div className="space-y-1">
                                <div className="flex justify-between text-[11px] text-slate-400">
                                    <span>Volume</span>
                                    <span>{Math.round(volume * 100)}%</span>
                                </div>
                                <input
                                    type="range"
                                    min="0"
                                    max="1"
                                    step="0.05"
                                    aria-label={`${title} volume`}
                                    value={volume}
                                    onChange={(e) => setSoundVolume(id, Number(e.target.value))}
                                    className="w-full accent-brand-500 bg-slate-800 h-1.5 rounded-lg cursor-pointer"
                                />
                            </div>
                        </div>
                    );
                })}
            </div>
        </section>
    );
};
