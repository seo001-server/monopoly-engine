import type { Command } from "@/engine/commands";

export class CommandQueue {

  private readonly queue: Command[] = [];

  enqueue(command: Command): void {

    this.queue.push(command);

  }

  dequeue(): Command | undefined {

    return this.queue.shift();

  }

  isEmpty(): boolean {

    return this.queue.length === 0;

  }

  clear(): void {

    this.queue.length = 0;

  }

}