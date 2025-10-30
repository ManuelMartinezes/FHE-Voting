export interface GenericStringStorage {
  getItem(key: string): Promise<string | null>;
  setItem(key: string, value: string): Promise<void>;
  removeItem(key: string): Promise<void>;
}

export class InMemoryStringStorage implements GenericStringStorage {
  #map = new Map<string, string>();
  async getItem(key: string): Promise<string | null> {
    return this.#map.has(key) ? (this.#map.get(key) as string) : null;
  }
  async setItem(key: string, value: string): Promise<void> {
    this.#map.set(key, value);
  }
  async removeItem(key: string): Promise<void> {
    this.#map.delete(key);
  }
}


