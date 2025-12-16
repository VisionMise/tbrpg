/**
 * Music Manager
 * --------------------------------------
 * Handles background music playback using the Web Audio API.
 * Supports looping, crossfading, and volume control.
 *
 * Features:
 *  - Seamless looping of background tracks
 *  - Fade in/out transitions
 *  - Volume control with mute toggle
 *  - Automatic pause/resume on page visibility change
 *
 * Usage:
 *  - Call `init()` once (after user interaction for autoplay policy).
 *  - Use `play(url)` to start a track.
 *  - Use `stop()` or `fadeOut()` to stop playback.
 */

/**
 * State of the music manager.
 */
export interface MusicState {
	/** Whether audio is currently muted. */
	muted: boolean;
	/** Current volume (0-1). */
	volume: number;
	/** Currently playing track URL. */
	currentTrack: string | null;
	/** Whether music is playing. */
	isPlaying: boolean;
}

/**
 * Singleton music manager for background music.
 */
class MusicManager {
	/** Web Audio context. */
	private ctx: AudioContext | null = null;

	/** Gain node for volume control. */
	private gainNode: GainNode | null = null;

	/** Current audio buffer source. */
	private source: AudioBufferSourceNode | null = null;

	/** Current track URL (for resuming). */
	private currentTrackUrl: string | null = null;

	/** Cached audio buffers by URL. */
	private bufferCache = new Map<string, AudioBuffer>();

	/** Whether manager has been initialized. */
	private initialized = false;

	/** Master volume (0-1). */
	private volume = 0.5;

	/** Muted state. */
	private muted = false;

	/** Whether music is currently playing. */
	private isPlaying = false;

	/** Active fade interval ID. */
	private fadeInterval: number | null = null;

	/**
	 * Initialize the audio context.
	 * Call this after user interaction (e.g., button click) to comply
	 * with browser autoplay policies.
	 */
	init(): void {
		if (this.initialized) return;

		try {
			this.ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
			this.gainNode = this.ctx.createGain();
			this.gainNode.connect(this.ctx.destination);
			this.gainNode.gain.value = this.muted ? 0 : this.volume;
			this.initialized = true;
			console.log("[MusicManager] Initialized");
		} catch (e) {
			console.error("[MusicManager] Failed to initialize:", e);
		}
	}

	/**
	 * Load an audio file and cache the buffer.
	 * @param url URL of the audio file.
	 * @returns Promise resolving to the AudioBuffer.
	 */
	async load(url: string): Promise<AudioBuffer> {
		// Return cached buffer if available
		if (this.bufferCache.has(url)) {
			return this.bufferCache.get(url)!;
		}

		if (!this.ctx) {
			throw new Error("MusicManager not initialized");
		}

		try {
			const response = await fetch(url);
			const arrayBuffer = await response.arrayBuffer();
			const audioBuffer = await this.ctx.decodeAudioData(arrayBuffer);
			this.bufferCache.set(url, audioBuffer);
			return audioBuffer;
		} catch (e) {
			console.error(`[MusicManager] Failed to load: ${url}`, e);
			throw e;
		}
	}

	/**
	 * Play a music track.
	 * @param url URL of the audio file.
	 * @param loop Whether to loop the track (default: true).
	 * @param fadeIn Fade in duration in seconds (default: 0).
	 */
	async play(url: string, loop = true, fadeIn = 0): Promise<void> {
		if (!this.ctx || !this.gainNode) {
			console.warn("[MusicManager] Not initialized, call init() first");
			return;
		}

		// Stop current track
		this.stopInternal();

		try {
			const buffer = await this.load(url);

			// Create new source
			this.source = this.ctx.createBufferSource();
			this.source.buffer = buffer;
			this.source.loop = loop;
			this.source.connect(this.gainNode);

			// Handle fade in
			if (fadeIn > 0) {
				this.gainNode.gain.value = 0;
				this.fadeTo(this.muted ? 0 : this.volume, fadeIn);
			} else {
				this.gainNode.gain.value = this.muted ? 0 : this.volume;
			}

			this.source.start(0);
			this.currentTrackUrl = url;
			this.isPlaying = true;
			console.log(`[MusicManager] Playing: ${url}`);
		} catch (e) {
			console.error(`[MusicManager] Failed to play: ${url}`, e);
		}
	}

	/**
	 * Stop music playback immediately.
	 */
	stop(): void {
		this.stopInternal();
		this.currentTrackUrl = null;
		this.isPlaying = false;
		console.log("[MusicManager] Stopped");
	}

	/**
	 * Internal stop without clearing track URL.
	 */
	private stopInternal(): void {
		this.clearFade();
		if (this.source) {
			try {
				this.source.stop();
			} catch {
				// Ignore errors if already stopped
			}
			this.source.disconnect();
			this.source = null;
		}
	}

	/**
	 * Fade out and stop music.
	 * @param duration Fade duration in seconds.
	 */
	fadeOut(duration = 1): Promise<void> {
		return new Promise(resolve => {
			if (!this.gainNode || !this.isPlaying) {
				resolve();
				return;
			}

			this.fadeTo(0, duration, () => {
				this.stop();
				resolve();
			});
		});
	}

	/**
	 * Fade volume to target value.
	 * @param target Target volume (0-1).
	 * @param duration Duration in seconds.
	 * @param onComplete Callback when fade completes.
	 */
	private fadeTo(target: number, duration: number, onComplete?: () => void): void {
		if (!this.gainNode) return;

		this.clearFade();

		const startVolume = this.gainNode.gain.value;
		const startTime = performance.now();
		const durationMs = duration * 1000;

		this.fadeInterval = window.setInterval(() => {
			const elapsed = performance.now() - startTime;
			const progress = Math.min(1, elapsed / durationMs);
			const currentVolume = startVolume + (target - startVolume) * progress;

			if (this.gainNode) {
				this.gainNode.gain.value = currentVolume;
			}

			if (progress >= 1) {
				this.clearFade();
				onComplete?.();
			}
		}, 16) as unknown as number;
	}

	/**
	 * Clear any active fade.
	 */
	private clearFade(): void {
		if (this.fadeInterval !== null) {
			clearInterval(this.fadeInterval);
			this.fadeInterval = null;
		}
	}

	/**
	 * Set master volume.
	 * @param volume Volume level (0-1).
	 */
	setVolume(volume: number): void {
		this.volume = Math.max(0, Math.min(1, volume));
		if (this.gainNode && !this.muted) {
			this.gainNode.gain.value = this.volume;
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
		if (this.gainNode) {
			this.gainNode.gain.value = muted ? 0 : this.volume;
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
	 * Pause playback (for page visibility changes).
	 */
	pause(): void {
		if (this.ctx && this.ctx.state === "running") {
			this.ctx.suspend();
			console.log("[MusicManager] Paused");
		}
	}

	/**
	 * Resume playback.
	 */
	resume(): void {
		if (this.ctx && this.ctx.state === "suspended") {
			this.ctx.resume();
			console.log("[MusicManager] Resumed");
		}
	}

	/**
	 * Get current state.
	 */
	getState(): MusicState {
		return {
			muted: this.muted,
			volume: this.volume,
			currentTrack: this.currentTrackUrl,
			isPlaying: this.isPlaying,
		};
	}

	/**
	 * Check if initialized.
	 */
	isInitialized(): boolean {
		return this.initialized;
	}

	/**
	 * Destroy the manager and release resources.
	 */
	destroy(): void {
		this.stop();
		this.bufferCache.clear();
		if (this.ctx) {
			this.ctx.close();
			this.ctx = null;
		}
		this.gainNode = null;
		this.initialized = false;
		console.log("[MusicManager] Destroyed");
	}
}

/** Singleton instance. */
export const music = new MusicManager();
