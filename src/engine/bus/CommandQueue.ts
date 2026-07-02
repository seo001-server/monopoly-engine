import type { Command } from "@/engine/commands";

export class CommandQueue {
  private readonly queue: Command[] = [];

  enqueue(command: Command): void {
    this.queue.push(command);
  }

  dequeue(): Command | undefined {
    return this.queue.shift();
  }

  peek(): Command | undefined {
    return this.queue[0];
  }

  clear(): void {
    this.queue.length = 0;
  }

  isEmpty(): boolean {
    return this.queue.length === 0;
  }

  get size(): number {
    return this.queue.length;
  }
}