// Web Audio API soundscape player and completion chime synthesizer

class SoundEngine {
    private ctx: AudioContext | null = null;
    private activeSources: Map<string, { source: AudioBufferSourceNode; gainNode: GainNode }> = new Map();

    private getContext(): AudioContext {
        if (!this.ctx) {
            const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
            this.ctx = new AudioCtx();
        }
        if (this.ctx.state === 'suspended') {
            void this.ctx.resume().catch(() => {});
        }
        return this.ctx;
    }

    private createWhiteNoiseBuffer(ctx: AudioContext): AudioBuffer {
        const bufferSize = ctx.sampleRate * 5;
        const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
        const data = buffer.getChannelData(0);
        for (let i = 0; i < bufferSize; i++) {
            data[i] = Math.random() * 2 - 1;
        }
        return buffer;
    }

    private createBrownNoiseBuffer(ctx: AudioContext): AudioBuffer {
        const bufferSize = ctx.sampleRate * 5;
        const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
        const data = buffer.getChannelData(0);
        let lastOut = 0.0;
        for (let i = 0; i < bufferSize; i++) {
            const white = Math.random() * 2 - 1;
            data[i] = (lastOut + 0.02 * white) / 1.02;
            lastOut = data[i];
            data[i] *= 3.5;
        }
        return buffer;
    }

    /**
     * Play or update volume for ambient noise tracks (0.0 to 1.0)
     */
    public setNoiseVolume(type: 'white' | 'brown' | 'rain', volume: number): void {
        const ctx = this.getContext();
        const normalizedVol = Math.max(0, Math.min(1, volume));
        const existing = this.activeSources.get(type);

        if (normalizedVol === 0) {
            if (existing) {
                try {
                    existing.source.stop();
                } catch {
                    // Ignore if already stopped
                }
                existing.source.disconnect();
                existing.gainNode.disconnect();
                this.activeSources.delete(type);
            }
            return;
        }

        if (existing) {
            existing.gainNode.gain.setTargetAtTime(normalizedVol * 0.3, ctx.currentTime, 0.05);
            return;
        }

        let buffer: AudioBuffer;
        if (type === 'brown' || type === 'rain') {
            buffer = this.createBrownNoiseBuffer(ctx);
        } else {
            buffer = this.createWhiteNoiseBuffer(ctx);
        }

        const source = ctx.createBufferSource();
        source.buffer = buffer;
        source.loop = true;

        const gainNode = ctx.createGain();
        gainNode.gain.setValueAtTime(normalizedVol * 0.3, ctx.currentTime);

        if (type === 'rain') {
            const filter = ctx.createBiquadFilter();
            filter.type = 'lowpass';
            filter.frequency.setValueAtTime(1000, ctx.currentTime);
            source.connect(filter);
            filter.connect(gainNode);
        } else {
            source.connect(gainNode);
        }

        gainNode.connect(ctx.destination);
        source.start();

        this.activeSources.set(type, { source, gainNode });
    }

    /**
     * Play a dual-tone chime (E5 -> A5) upon Pomodoro completion
     */
    public playAlarm(): void {
        const ctx = this.getContext();
        const now = ctx.currentTime;

        const notes = [659.25, 880.0];
        notes.forEach((freq, idx) => {
            const osc = ctx.createOscillator();
            const gain = ctx.createGain();

            osc.type = 'sine';
            osc.frequency.setValueAtTime(freq, now + idx * 0.2);

            gain.gain.setValueAtTime(0, now + idx * 0.2);
            gain.gain.linearRampToValueAtTime(0.4, now + idx * 0.2 + 0.05);
            gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.2 + 0.8);

            osc.connect(gain);
            gain.connect(ctx.destination);

            osc.start(now + idx * 0.2);
            osc.stop(now + idx * 0.2 + 0.8);
        });
    }

    public stopAll(): void {
        this.activeSources.forEach(({ source, gainNode }) => {
            try {
                source.stop();
            } catch {
                // Ignore if already stopped
            }
            source.disconnect();
            gainNode.disconnect();
        });
        this.activeSources.clear();
    }
}

export const soundEngine = new SoundEngine();