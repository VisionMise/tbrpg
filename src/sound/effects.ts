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

/**
 * Named sound effects mapping.
 * Maps friendly names to synthesized or placeholder implementations.
 */
const SOUND_REGISTRY: Record<string, () => void> = {};

/**
 * Generate a simple beep sound using oscillator.
 * Used as placeholder until real SFX assets are available.
 */
function generateBeep(
  frequency: number,
  duration: number,
  type: OscillatorType = "square",
  volume = 0.2
): void {
  if (!sfx.isInitialized()) return;
  
  try {
    // Access the audio context through the sfx manager's internal state
    // This is a workaround until we have real sound files
    const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
    const oscillator = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    
    oscillator.type = type;
    oscillator.frequency.value = frequency;
    oscillator.connect(gain);
    gain.connect(audioCtx.destination);
    
    gain.gain.value = volume;
    gain.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + duration);
    
    oscillator.start(audioCtx.currentTime);
    oscillator.stop(audioCtx.currentTime + duration);
    
    // Cleanup after sound ends
    oscillator.onended = () => {
      oscillator.disconnect();
      gain.disconnect();
      audioCtx.close();
    };
  } catch (e) {
    // Silently fail if audio not available
  }
}

/**
 * Register built-in synthesized sounds.
 */
function registerBuiltInSounds(): void {
  // Menu navigation - short blip
  SOUND_REGISTRY["menu_move"] = () => generateBeep(440, 0.05, "square", 0.15);
  
  // Menu selection - higher pitched confirm
  SOUND_REGISTRY["menu_select"] = () => {
    generateBeep(660, 0.08, "square", 0.2);
    setTimeout(() => generateBeep(880, 0.08, "square", 0.2), 60);
  };
  
  // Menu back/cancel - descending tone
  SOUND_REGISTRY["menu_back"] = () => {
    generateBeep(440, 0.08, "square", 0.15);
    setTimeout(() => generateBeep(330, 0.08, "square", 0.15), 50);
  };
  
  // Menu error/invalid action
  SOUND_REGISTRY["menu_error"] = () => {
    generateBeep(220, 0.1, "sawtooth", 0.15);
    setTimeout(() => generateBeep(220, 0.1, "sawtooth", 0.15), 100);
  };
  
  // Item pickup
  SOUND_REGISTRY["item_pickup"] = () => {
    generateBeep(523, 0.08, "square", 0.2);
    setTimeout(() => generateBeep(659, 0.08, "square", 0.2), 50);
    setTimeout(() => generateBeep(784, 0.1, "square", 0.2), 100);
  };
  
  // Coin/gold sound
  SOUND_REGISTRY["coin"] = () => generateBeep(1318, 0.1, "sine", 0.2);
  
  // Level up fanfare
  SOUND_REGISTRY["level_up"] = () => {
    const notes = [523, 659, 784, 1047];
    notes.forEach((freq, i) => {
      setTimeout(() => generateBeep(freq, 0.15, "square", 0.2), i * 100);
    });
  };
  
  // Battle hit
  SOUND_REGISTRY["hit"] = () => generateBeep(150, 0.1, "sawtooth", 0.25);
  
  // Critical hit
  SOUND_REGISTRY["critical"] = () => {
    generateBeep(200, 0.08, "sawtooth", 0.3);
    setTimeout(() => generateBeep(400, 0.12, "square", 0.25), 50);
  };
  
  // Heal sound
  SOUND_REGISTRY["heal"] = () => {
    generateBeep(392, 0.1, "sine", 0.2);
    setTimeout(() => generateBeep(523, 0.1, "sine", 0.2), 80);
    setTimeout(() => generateBeep(659, 0.15, "sine", 0.2), 160);
  };
  
  // Magic cast
  SOUND_REGISTRY["magic"] = () => {
    generateBeep(262, 0.15, "sine", 0.15);
    generateBeep(330, 0.15, "sine", 0.15);
  };
  
  // Victory jingle
  SOUND_REGISTRY["victory"] = () => {
    const notes = [523, 523, 523, 698, 659, 698, 784];
    const durations = [0.1, 0.1, 0.1, 0.3, 0.15, 0.15, 0.4];
    let time = 0;
    notes.forEach((freq, i) => {
      setTimeout(() => generateBeep(freq, durations[i], "square", 0.2), time);
      time += durations[i] * 1000 + 20;
    });
  };
  
  // Game over
  SOUND_REGISTRY["game_over"] = () => {
    const notes = [392, 370, 349, 330];
    notes.forEach((freq, i) => {
      setTimeout(() => generateBeep(freq, 0.3, "triangle", 0.2), i * 250);
    });
  };
  
  // Save sound
  SOUND_REGISTRY["save"] = () => {
    generateBeep(523, 0.1, "sine", 0.2);
    setTimeout(() => generateBeep(659, 0.15, "sine", 0.2), 100);
  };
  
  // Load sound
  SOUND_REGISTRY["load"] = () => {
    generateBeep(659, 0.1, "sine", 0.2);
    setTimeout(() => generateBeep(523, 0.15, "sine", 0.2), 100);
  };
}

// Initialize built-in sounds
registerBuiltInSounds();

/**
 * Play a named sound effect.
 * Uses synthesized sounds as placeholders until real assets are available.
 * @param name Name of the sound to play.
 */
export function playSound(name: string): void {
  const soundFn = SOUND_REGISTRY[name];
  if (soundFn) {
    soundFn();
  } else {
    console.warn(`[SFX] Unknown sound: ${name}`);
  }
}

/**
 * Check if a named sound exists.
 * @param name Name of the sound.
 */
export function hasSound(name: string): boolean {
  return name in SOUND_REGISTRY;
}

/**
 * Register a custom named sound.
 * @param name Name for the sound.
 * @param fn Function to execute when playing.
 */
export function registerSound(name: string, fn: () => void): void {
  SOUND_REGISTRY[name] = fn;
}
