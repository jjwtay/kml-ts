/** Reading properties whose values can be of any type, keeping track of what was used. */

/** Gives the value it wants, or `undefined` when `value` is not one. */
export type Reader<T> = (value: unknown) => T | undefined;

/** The properties of a feature, of which each is used once. */
export class Properties {
  readonly #left: Map<string, unknown>;

  constructor(properties: object | null) {
    this.#left = new Map(Object.entries(properties ?? {}));
  }

  /**
   * Uses the property `name` when `read` understands its value. A property
   * that it does not understand is left, to be kept as data.
   */
  take<T>(name: string, read: Reader<T>): T | undefined {
    const value = read(this.#left.get(name));
    if (value !== undefined) {
      this.#left.delete(name);
    }
    return value;
  }

  /** Puts `value` in the place of what was used. */
  put(name: string, value: unknown): void {
    this.#left.set(name, value);
  }

  drop(names: readonly string[]): void {
    for (const name of names) {
      this.#left.delete(name);
    }
  }

  /** The properties that nothing used. */
  left(): ReadonlyMap<string, unknown> {
    return this.#left;
  }
}

/** Whether `value` is an object with properties: not a list and not `null`. */
export function isRecord(value: unknown): value is Readonly<Record<string, unknown>> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/** A text. A number is one too: it is often the name of a feature. */
export const text: Reader<string> = (value) =>
  typeof value === "string" ? value : typeof value === "number" ? String(value) : undefined;

export const boolean: Reader<boolean> = (value) => (typeof value === "boolean" ? value : undefined);

/** A finite number, also when it is written as text. */
export const number: Reader<number> = (value) => {
  const result =
    typeof value === "string" && value.trim() !== "" ? Number(value) : (value as unknown);
  return typeof result === "number" && Number.isFinite(result) ? result : undefined;
};
