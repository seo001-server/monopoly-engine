import type { RandomService } from "./RandomService";

export class RandomServiceImpl implements RandomService {
  nextInt(min: number, max: number): number {
    return Math.floor(Math.random() * (max - min + 1)) + min;
  }
}