import { parseTree, type Node, type ParseError } from "jsonc-parser";
import { readDate } from "./dateTime.js";
import { enumInteger, integerValue, readDecimal } from "./decimal.js";
export { day, minDate } from "./dateTime.js";
export class JsonValue {
    private constructor(
        private readonly source: string,
        private readonly node?: Node,
    ) {}
    static parse(source: string) {
        const errors: ParseError[] = [];
        const node = parseTree(source, errors, {
            disallowComments: true,
            allowTrailingComma: false,
        });
        if (!node || errors.length) throw new SyntaxError("Invalid JSON");
        return new JsonValue(source, node);
    }
    get value(): unknown {
        return this.node?.value;
    }
    get raw() {
        return this.node
            ? this.source.slice(
                  this.node.offset,
                  this.node.offset + this.node.length,
              )
            : "";
    }
    get isObject() {
        return this.node?.type === "object";
    }
    get isArray() {
        return this.node?.type === "array";
    }
    entries(): [string, JsonValue][] {
        return (this.node?.children ?? []).map((child, index) => {
            if (this.isArray)
                return [String(index), new JsonValue(this.source, child)];
            return [
                child.children![0]!.value as string,
                new JsonValue(this.source, child.children![1]),
            ];
        });
    }
    Get(name: string) {
        const props = this.isObject ? this.node?.children : undefined;
        // JsonElement.TryGetProperty returns the last exact match.
        for (let i = (props?.length ?? 0) - 1; i >= 0; i--) {
            const children = props![i]!.children!;
            if (children[0]!.value === name)
                return new JsonValue(this.source, children[1]);
        }
        const match = props?.find(
            (p) =>
                (p.children![0]!.value as string).toLowerCase() ===
                name.toLowerCase(),
        );
        return new JsonValue(this.source, match?.children?.[1]);
    }
    Items(): JsonValue[] {
        return this.isArray
            ? this.node!.children!.map((n) => new JsonValue(this.source, n))
            : [];
    }
    Exists() {
        return this.node !== undefined && this.node.type !== "null";
    }
    Text() {
        if (typeof this.value === "boolean")
            return this.value ? "True" : "False";
        return typeof this.value === "number"
            ? this.raw
            : typeof this.value === "string"
              ? this.value
              : "";
    }
    Str(name: string) {
        return this.Get(name).Text();
    }
    StrOr(name: string, fallback: string) {
        return this.Str(name) || fallback;
    }
    Dec(name: string) {
        return readDecimal(this.Str(name));
    }
    Long(name: string): number | bigint {
        const n = integerValue(this.Str(name), 64);
        return Number.isSafeInteger(Number(n)) ? Number(n) : n;
    }
    Int(name: string) {
        return Number(integerValue(this.Str(name), 32));
    }
    IntOr(name: string, fallback: number) {
        const n = this.Int(name);
        return n > 0 ? n : fallback;
    }
    Enum<T extends number>(name: string): T | null {
        return enumInteger(this.Str(name)) as T | null;
    }
    Bool(name: string) {
        return this.Get(name).value === true;
    }
    Date(name: string) {
        return readDate(this.Str(name));
    }
    DateOrNull(name: string) {
        return this.Get(name).Exists() ? this.Date(name) : null;
    }
}
