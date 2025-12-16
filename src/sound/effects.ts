/**
 * Sound Effects Manager
 * --------------------------------------
 * Handles short, one-shot sound effects using the Web Audio API.
 * Supports multiple concurrent sounds, volume control, and sound pooling.
 *
 * Features:
 *  - One-shot playback for UI clicks, hits, pickups, etc.
 *  - Sound pooling to allow overlapping plays of the same sound
 *  - Per-sound volume control
 *  - Preloading of frequently used sounds
 *
 * Usage:
 *  - Call `init()` once (after user interaction for autoplay policy).
 *  - Use `preload(url)` to cache sounds ahead of time.
 *  - Use `play(url, volume?)` to trigger a sound effect.
 */

/**
 * Pooled sound instance for concurrent playback.
 */
interface SoundInstance {
	source: AudioBufferSourceNode;
	gain: GainNode;
}

/**
 * Singleton sound effects manager.
 */
class SFXManager {
	/** Web Audio context (shared with music if possible). */
	private ctx: AudioContext | null = null;

	/** Master gain node for all SFX. */
	private masterGain: GainNode | null = null;

	/** Cached audio buffers by URL. */
	private bufferCache = new Map<string, AudioBuffer>();

	/** Active sound instances (for cleanup). */
	private activeInstances: Set<SoundInstance> = new Set();

	/** Whether manager has been initialized. */
	private initialized = false;

	/** Master volume (0-1). */
	private volume = 0.7;

	/** Muted state. */
	private muted = false;

	/** Maximum concurrent sounds (to prevent audio overload). */
	private maxConcurrent = 16;

	/**
	 * Initialize the audio context.
	 * Can share context with MusicManager if passed.
	 * @param sharedContext Optional shared AudioContext.
	 */
	init(sharedContext?: AudioContext): void {
		if (this.initialized) return;

		try {
			this.ctx = sharedContext || new (window.AudioContext || (window as any).webkitAudioContext)();
			this.masterGain = this.ctx.createGain();
			this.masterGain.connect(this.ctx.destination);
			this.masterGain.gain.value = this.muted ? 0 : this.volume;
			this.initialized = true;
			console.log("[SFXManager] Initialized");
		} catch (e) {
			console.error("[SFXManager] Failed to initialize:", e);
		}
	}

	/**
	 * Preload a sound effect.
	 * @param url URL of the audio file.
	 * @returns Promise resolving when loaded.
	 */
	async preload(url: string): Promise<void> {
		if (this.bufferCache.has(url)) return;

		if (!this.ctx) {
			throw new Error("SFXManager not initialized");
		}

		try {
			const response = await fetch(url);
			const arrayBuffer = await response.arrayBuffer();
			const audioBuffer = await this.ctx.decodeAudioData(arrayBuffer);
			this.bufferCache.set(url, audioBuffer);
			console.log(`[SFXManager] Preloaded: ${url}`);
		} catch (e) {
			console.error(`[SFXManager] Failed to preload: ${url}`, e);
			throw e;
		}
	}

	/**
	 * Preload multiple sounds.
	 * @param urls Array of URLs to preload.
	 */
	async preloadAll(urls: string[]): Promise<void> {
		await Promise.all(urls.map(url => this.preload(url)));
	}

	/**
	 * Play a sound effect.
	 * @param url URL of the audio file.
	 * @param volume Individual volume (0-1), multiplied by master volume.
	 * @returns Promise resolving when playback starts.
	 */
	async play(url: string, volume = 1): Promise<void> {
		if (!this.ctx || !this.masterGain) {
			console.warn("[SFXManager] Not initialized");
			return;
		}

		// Limit concurrent sounds
		if (this.activeInstances.size >= this.maxConcurrent) {
			console.warn("[SFXManager] Max concurrent sounds reached");
			return;
		}

		// Resume context if suspended (browser autoplay policy)
		if (this.ctx.state === "suspended") {
			await this.ctx.resume();
		}

		try {
			// Get or load buffer
			let buffer = this.bufferCache.get(url);
			if (!buffer) {
				await this.preload(url);
				buffer = this.bufferCache.get(url);
			}

			if (!buffer) {
				console.error(`[SFXManager] No buffer for: ${url}`);
				return;
			}

			// Create source and individual gain
			const source = this.ctx.createBufferSource();
			const gain = this.ctx.createGain();

			source.buffer = buffer;
			source.connect(gain);
			gain.connect(this.masterGain);

			// Set volume (individual * master, respecting mute)
			const effectiveVolume = this.muted ? 0 : volume;
			gain.gain.value = effectiveVolume;

			const instance: SoundInstance = { source, gain };
			this.activeInstances.add(instance);

			// Cleanup when done
			source.onended = () => {
				this.activeInstances.delete(instance);
				source.disconnect();
				gain.disconnect();
			};

			source.start(0);
		} catch (e) {
			console.error(`[SFXManager] Failed to play: ${url}`, e);
		}
	}

	/**
	 * Play a sound with pitch variation (for variety).
	 * @param url URL of the audio file.
	 * @param volume Volume (0-1).
	 * @param pitchVariation Random pitch variation range (e.g., 0.1 = ±10%).
	 */
	async playVaried(url: string, volume = 1, pitchVariation = 0.05): Promise<void> {
		if (!this.ctx || !this.masterGain) return;

		// Apply random pitch variation
		const pitchFactor = 1 + (Math.random() - 0.5) * 2 * pitchVariation;

		try {
			let buffer = this.bufferCache.get(url);
			if (!buffer) {
				await this.preload(url);
				buffer = this.bufferCache.get(url);
			}

			if (!buffer || this.activeInstances.size >= this.maxConcurrent) return;

			const source = this.ctx.createBufferSource();
			const gain = this.ctx.createGain();

			source.buffer = buffer;
			source.playbackRate.value = pitchFactor;
			source.connect(gain);
			gain.connect(this.masterGain);

			const effectiveVolume = this.muted ? 0 : volume;
			gain.gain.value = effectiveVolume;

			const instance: SoundInstance = { source, gain };
			this.activeInstances.add(instance);

			source.onended = () => {
				this.activeInstances.delete(instance);
				source.disconnect();
				gain.disconnect();
			};

			source.start(0);
		} catch (e) {
			console.error(`[SFXManager] Failed to play varied: ${url}`, e);
		}
	}

	/**
	 * Stop all currently playing sounds.
	 */
	stopAll(): void {
		for (const instance of this.activeInstances) {
			try {
				instance.source.stop();
			} catch {
				// Ignore errors
			}
			instance.source.disconnect();
			instance.gain.disconnect();
		}
		this.activeInstances.clear();
		console.log("[SFXManager] Stopped all");
	}

	/**
	 * Set master volume.
	 * @param volume Volume level (0-1).
	 */
	setVolume(volume: number): void {
		this.volume = Math.max(0, Math.min(1, volume));
		if (this.masterGain && !this.muted) {
			this.masterGain.gain.value = this.volume;
		}
	}

	/**
	 * Get current volume.
	 */
	getVolume(): number {
		return this.volume;
	}

	/**
	 * Set muted state.
	 * @param muted Whether to mute.
	 */
	setMuted(muted: boolean): void {
		this.muted = muted;
		if (this.masterGain) {
			this.masterGain.gain.value = muted ? 0 : this.volume;
		}
	}

	/**
	 * Toggle mute state.
	 */
	toggleMute(): boolean {
		this.setMuted(!this.muted);
		return this.muted;
	}

	/**
	 * Check if muted.
	 */
	isMuted(): boolean {
		return this.muted;
	}

	/**
	 * Get number of currently playing sounds.
	 */
	getActiveCount(): number {
		return this.activeInstances.size;
	}

	/**
	 * Check if initialized.
	 */
	isInitialized(): boolean {
		return this.initialized;
	}

	/**
	 * Clear buffer cache (to free memory).
	 */
	clearCache(): void {
		this.bufferCache.clear();
		console.log("[SFXManager] Cache cleared");
	}

	/**
	 * Destroy the manager and release resources.
	 */
	destroy(): void {
		this.stopAll();
		this.bufferCache.clear();
		if (this.ctx) {
			this.ctx.close();
			this.ctx = null;
		}
		this.masterGain = null;
		this.initialized = false;
		console.log("[SFXManager] Destroyed");
	}
}

/** Singleton instance. */
export const sfx = new SFXManager();
