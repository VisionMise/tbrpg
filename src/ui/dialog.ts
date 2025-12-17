/**
 * Dialog System
 * --------------------------------------
 * Displays dialog boxes with typewriter text effect.
 * Handles multi-page dialogs and simple choices.
 */
import type { FrameInput } from "../types.js";
import { Action } from "../types.js";

/**
 * Dialog box configuration.
 */
const DIALOG_CONFIG = {
	/** Characters per second for typewriter effect. */
	textSpeed: 30,
	/** Box position and size. */
	boxX: 10,
	boxY: 120,
	boxWidth: 300,
	boxHeight: 50,
	/** Text padding. */
	padding: 8,
	/** Line height. */
	lineHeight: 14,
	/** Max lines visible. */
	maxLines: 3,
};

/**
 * Dialog state.
 */
interface DialogState {
	/** All pages of dialog text. */
	pages: string[];
	/** Current page index. */
	currentPage: number;
	/** Speaker name (optional). */
	speaker: string | null;
	/** Characters displayed so far on current page. */
	displayedChars: number;
	/** Whether current page is complete. */
	pageComplete: boolean;
	/** Callback when dialog ends. */
	onComplete: (() => void) | null;
}

/**
 * Active dialog state (null if no dialog).
 */
let activeDialog: DialogState | null = null;

/**
 * Check if dialog is currently active.
 */
export function isDialogActive(): boolean {
	return activeDialog !== null;
}

/**
 * Start a new dialog.
 * @param pages Array of dialog text pages.
 * @param speaker Optional speaker name.
 * @param onComplete Callback when dialog finishes.
 */
export function startDialog(
	pages: string[],
	speaker: string | null = null,
	onComplete: (() => void) | null = null
): void {
	if (pages.length === 0) return;

	activeDialog = {
		pages,
		currentPage: 0,
		speaker,
		displayedChars: 0,
		pageComplete: false,
		onComplete,
	};
}

/**
 * Start dialog from a simple message.
 */
export function showMessage(text: string, onComplete?: () => void): void {
	startDialog([text], null, onComplete ?? null);
}

/**
 * Update dialog state.
 */
export function updateDialog(dt: number, input: FrameInput): void {
	if (!activeDialog) return;

	const currentText = activeDialog.pages[activeDialog.currentPage];
	const totalChars = currentText.length;

	if (!activeDialog.pageComplete) {
		// Advance typewriter
		activeDialog.displayedChars += DIALOG_CONFIG.textSpeed * dt;

		// Allow skip with confirm
		if (input.justPressed[Action.Confirm]) {
			activeDialog.displayedChars = totalChars;
		}

		if (activeDialog.displayedChars >= totalChars) {
			activeDialog.displayedChars = totalChars;
			activeDialog.pageComplete = true;
		}
	} else {
		// Page is complete, wait for input
		if (input.justPressed[Action.Confirm]) {
			// Advance to next page or close
			activeDialog.currentPage++;
			if (activeDialog.currentPage >= activeDialog.pages.length) {
				// Dialog complete
				const callback = activeDialog.onComplete;
				activeDialog = null;
				if (callback) callback();
			} else {
				// Reset for next page
				activeDialog.displayedChars = 0;
				activeDialog.pageComplete = false;
			}
		}

		// Cancel closes dialog immediately
		if (input.justPressed[Action.Cancel]) {
			const callback = activeDialog.onComplete;
			activeDialog = null;
			if (callback) callback();
		}
	}
}

/**
 * Render dialog box.
 */
export function renderDialog(ctx: CanvasRenderingContext2D): void {
	if (!activeDialog) return;

	const { boxX, boxY, boxWidth, boxHeight, padding, lineHeight } = DIALOG_CONFIG;

	// Box background
	ctx.fillStyle = "#0e1525ee";
	ctx.fillRect(boxX, boxY, boxWidth, boxHeight);

	// Box border
	ctx.strokeStyle = "#2dd4bf";
	ctx.lineWidth = 2;
	ctx.strokeRect(boxX, boxY, boxWidth, boxHeight);

	// Speaker name (if any)
	let textY = boxY + padding + 10;
	if (activeDialog.speaker) {
		ctx.fillStyle = "#2dd4bf";
		ctx.font = "bold 10px monospace";
		ctx.fillText(activeDialog.speaker, boxX + padding, textY);
		textY += lineHeight;
	}

	// Dialog text
	ctx.fillStyle = "#ffffff";
	ctx.font = "10px monospace";

	const currentText = activeDialog.pages[activeDialog.currentPage];
	const visibleText = currentText.substring(0, Math.floor(activeDialog.displayedChars));

	// Word wrap
	const maxWidth = boxWidth - padding * 2;
	const lines = wrapText(ctx, visibleText, maxWidth);

	for (let i = 0; i < Math.min(lines.length, DIALOG_CONFIG.maxLines); i++) {
		ctx.fillText(lines[i], boxX + padding, textY + i * lineHeight);
	}

	// Continue indicator (blinking)
	if (activeDialog.pageComplete) {
		const blink = Math.floor(Date.now() / 400) % 2 === 0;
		if (blink) {
			const indicatorX = boxX + boxWidth - padding - 8;
			const indicatorY = boxY + boxHeight - padding - 4;
			ctx.fillStyle = "#2dd4bf";
			ctx.beginPath();
			ctx.moveTo(indicatorX, indicatorY);
			ctx.lineTo(indicatorX + 6, indicatorY);
			ctx.lineTo(indicatorX + 3, indicatorY + 5);
			ctx.closePath();
			ctx.fill();
		}
	}
}

/**
 * Word wrap text to fit within max width.
 */
function wrapText(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
	const words = text.split(" ");
	const lines: string[] = [];
	let currentLine = "";

	for (const word of words) {
		const testLine = currentLine ? `${currentLine} ${word}` : word;
		const metrics = ctx.measureText(testLine);

		if (metrics.width > maxWidth && currentLine) {
			lines.push(currentLine);
			currentLine = word;
		} else {
			currentLine = testLine;
		}
	}

	if (currentLine) {
		lines.push(currentLine);
	}

	return lines;
}

/**
 * Close dialog immediately.
 */
export function closeDialog(): void {
	if (activeDialog?.onComplete) {
		activeDialog.onComplete();
	}
	activeDialog = null;
}
