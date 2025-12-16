export enum Action {
	Up = "Up",
	Down = "Down",
	Left = "Left",
	Right = "Right",
	Confirm = "Confirm",
	Cancel = "Cancel",
	Menu = "Menu"
}

export type InputState = Partial<Record<Action, boolean>>;

export interface GameObject {
	update(dt: number): void;
	draw(ctx: CanvasRenderingContext2D): void;
}

export interface Scene {
	init(): void;
	update(dt: number): void;
	render(ctx: CanvasRenderingContext2D): void;
	destroy?(): void;
}
