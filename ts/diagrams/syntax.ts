/**
 * A lenient reader for the part of D2 the check looks at: keys, values and maps.
 *
 * It is not a D2 compiler. It splits source into statements (`key: value { map }`), keeps
 * their lines, and never fails: source that D2 rejects is read as far as it goes, so the
 * other rules still work on a diagram that CR-STY-08 reports.
 */

/** One `key: value { map }` of D2 source. */
export interface Statement {
  /** The 1-based line of the key. */
  readonly line: number;
  /** The key as written, edges included (`a -> b`). */
  readonly key: string;
  /** The key split at dots (`a.style.fill` -> a, style, fill), quotes removed. */
  readonly segments: readonly string[];
  /** The value, without quotes; an array and a block string stay raw. */
  readonly value: string | null;
  /** The map, when there is one. */
  readonly children: readonly Statement[] | null;
}

const ARROWS = ["->", "<-", "--"];
const BLOCK_STRING = /(\|+)(`*)/uy;

/** Remove one pair of surrounding quotes. */
export function unquote(text: string): string {
  const first = text[0];
  return text.length >= 2 && first === text.at(-1) && (first === '"' || first === "'")
    ? text.slice(1, -1)
    : text;
}

/** Whether a key names a connection: an arrow outside parentheses. */
export function isEdge(text: string): boolean {
  let depth = 0;
  for (let index = 0; index < text.length; index += 1) {
    const char = text.charAt(index);
    if (char === "(" || char === "[") depth += 1;
    else if (char === ")" || char === "]") depth -= 1;
    else if (depth === 0 && ARROWS.includes(text.slice(index, index + 2))) return true;
  }
  return false;
}

/** One connection a key writes, its ends split at dots; `<-` is turned around, as D2 draws it. */
export interface WrittenEdge {
  readonly from: readonly string[];
  readonly to: readonly string[];
}

/**
 * Split a text at each separator outside quotes and parentheses or brackets, the first
 * separator listed winning where several start: the parts as written, and the separator
 * between each two.
 */
function splitOutside(
  text: string,
  separators: readonly string[],
): { parts: string[]; between: string[] } {
  const parts: string[] = [];
  const between: string[] = [];
  let current = "";
  let depth = 0;
  let quote = "";
  for (let index = 0; index < text.length; index += 1) {
    const char = text.charAt(index);
    const separator =
      quote === "" && depth === 0
        ? separators.find((candidate) => text.startsWith(candidate, index))
        : undefined;
    if (separator !== undefined) {
      parts.push(current);
      between.push(separator);
      current = "";
      index += separator.length - 1;
      continue;
    }
    if (quote !== "") {
      if (char === quote) quote = "";
    } else if (char === '"' || char === "'") {
      quote = char;
    } else if (char === "(" || char === "[") {
      depth += 1;
    } else if (char === ")" || char === "]") {
      depth -= 1;
    }
    current += char;
  }
  parts.push(current);
  return { parts, between };
}

/** The connections an edge key writes, in order (`a -> b -> c` writes two); none for any other key. */
export function writtenEdges(key: string): WrittenEdge[] {
  const { parts, between } = splitOutside(key, ["<->", ...ARROWS]);
  return between.map((arrow, index) => {
    const from = splitKey(parts[index] ?? "");
    const to = splitKey(parts[index + 1] ?? "");
    return arrow === "<-" ? { from: to, to: from } : { from, to };
  });
}

/** Split a key at dots outside quotes and parentheses; an edge stays whole. */
export function splitKey(key: string): string[] {
  if (isEdge(key)) return [key.trim()];
  return splitOutside(key, ["."]).parts.map((part) => unquote(part.trim()));
}

/** Every statement with its full key path, parents first. */
export function* walk(
  statements: readonly Statement[],
  parents: readonly string[] = [],
): Generator<[path: readonly string[], statement: Statement]> {
  for (const statement of statements) {
    const path = [...parents, ...statement.segments];
    yield [path, statement];
    if (statement.children !== null) yield* walk(statement.children, path);
  }
}

/** Read D2 source into statements; `lineOf` maps a source line to the line to report. */
export function parse(
  text: string,
  lineOf: (line: number) => number = (line) => line,
): Statement[] {
  return new Reader(text, lineOf).block(false);
}

class Reader {
  readonly #text: string;
  readonly #lineOf: (line: number) => number;
  /** The offsets at which each line starts. */
  readonly #starts: number[] = [0];
  #pos = 0;

  constructor(text: string, lineOf: (line: number) => number) {
    this.#text = text;
    this.#lineOf = lineOf;
    for (let at = text.indexOf("\n"); at !== -1; at = text.indexOf("\n", at + 1)) {
      this.#starts.push(at + 1);
    }
  }

  /** The 1-based line holding an offset. */
  #lineAt(pos: number): number {
    let low = 0;
    let high = this.#starts.length;
    while (low < high) {
      const middle = (low + high) >> 1;
      if (pos < (this.#starts[middle] ?? 0)) high = middle;
      else low = middle + 1;
    }
    return low;
  }

  #peek(): string {
    return this.#text.charAt(this.#pos);
  }

  #skipSpaces(): void {
    while (this.#peek() === " " || this.#peek() === "\t" || this.#peek() === "\r") this.#pos += 1;
  }

  /** Skip whitespace, `;` separators and comments. */
  #skipBlank(): void {
    while (this.#pos < this.#text.length) {
      const char = this.#text.charAt(this.#pos);
      if (" \t\r\n;".includes(char)) {
        this.#pos += 1;
      } else if (char === "#") {
        const end = this.#text.indexOf("\n", this.#pos);
        this.#pos = end === -1 ? this.#text.length : end;
      } else {
        return;
      }
    }
  }

  block(nested: boolean): Statement[] {
    const statements: Statement[] = [];
    for (;;) {
      this.#skipBlank();
      if (this.#pos >= this.#text.length) return statements;
      if (this.#peek() === "}") {
        this.#pos += 1;
        if (nested) return statements;
        continue;
      }
      statements.push(this.#statement());
    }
  }

  #statement(): Statement {
    const line = this.#lineOf(this.#lineAt(this.#pos));
    const key = this.#readKey();
    let value: string | null = null;
    let children: Statement[] | null = null;
    this.#skipSpaces();
    if (this.#peek() === ":") {
      this.#pos += 1;
      this.#skipSpaces();
      [value, children] = this.#readValue();
    } else if (this.#peek() === "{") {
      this.#pos += 1;
      children = this.block(true);
    }
    return { line, key, segments: splitKey(key), value, children };
  }

  #readKey(): string {
    const start = this.#pos;
    let quote = "";
    while (this.#pos < this.#text.length) {
      const char = this.#text.charAt(this.#pos);
      if (quote !== "") {
        if (char === "\\") this.#pos += 1;
        else if (char === quote || char === "\n") quote = "";
      } else if (char === '"' || char === "'") {
        quote = char;
      } else if (":{};#\n".includes(char)) {
        break;
      }
      this.#pos += 1;
    }
    return this.#text.slice(start, this.#pos).trim();
  }

  #readValue(): [string | null, Statement[] | null] {
    const char = this.#peek();
    if (char === "{") {
      this.#pos += 1;
      return [null, this.block(true)];
    }
    if (char === "|") return [this.#readBlockString(), null];
    if (char === "[") return [this.#readArray(), null];
    const value = char === '"' || char === "'" ? this.#readQuoted() : this.#readPlain();
    this.#skipSpaces();
    if (this.#peek() === "{") {
      this.#pos += 1;
      return [value, this.block(true)];
    }
    return [value, null];
  }

  #readQuoted(): string {
    const quote = this.#text.charAt(this.#pos);
    this.#pos += 1;
    const start = this.#pos;
    while (this.#pos < this.#text.length) {
      const char = this.#text.charAt(this.#pos);
      if (char === quote || char === "\n") break;
      this.#pos += char === "\\" ? 2 : 1;
    }
    const value = this.#text.slice(start, this.#pos);
    if (this.#peek() === quote) this.#pos += 1;
    return value;
  }

  #readPlain(): string {
    const start = this.#pos;
    while (this.#pos < this.#text.length) {
      const char = this.#text.charAt(this.#pos);
      if (char === "$" && this.#text.charAt(this.#pos + 1) === "{") {
        const end = this.#text.indexOf("}", this.#pos);
        this.#pos = end === -1 ? this.#text.length : end + 1;
        continue;
      }
      if ("{};#\n".includes(char)) break;
      this.#pos += 1;
    }
    return this.#text.slice(start, this.#pos).trim();
  }

  #readArray(): string {
    const start = this.#pos + 1;
    let depth = 0;
    let quote = "";
    while (this.#pos < this.#text.length) {
      const char = this.#text.charAt(this.#pos);
      if (quote !== "") {
        if (char === quote) quote = "";
      } else if (char === '"' || char === "'") {
        quote = char;
      } else if (char === "[") {
        depth += 1;
      } else if (char === "]") {
        depth -= 1;
        if (depth === 0) break;
      }
      this.#pos += 1;
    }
    const value = this.#text.slice(start, this.#pos);
    this.#pos += 1;
    return value;
  }

  #readBlockString(): string {
    BLOCK_STRING.lastIndex = this.#pos;
    const opening = BLOCK_STRING.exec(this.#text);
    if (opening === null) return ""; // the caller saw a pipe
    const closing = (opening[2] ?? "") + (opening[1] ?? "");
    const from = this.#pos + opening[0].length;
    const end = this.#text.indexOf(closing, from);
    const value = this.#text.slice(from, end === -1 ? this.#text.length : end);
    this.#pos = end === -1 ? this.#text.length : end + closing.length;
    return value;
  }
}
