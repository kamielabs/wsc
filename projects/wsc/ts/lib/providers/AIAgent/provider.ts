export interface AIAgentProvider {
	registerUser(): void;
	run(): void;
	config(): void
}
