import type { Command } from "@/engine/commands";

export type Dispatcher = (command: Command) => void;