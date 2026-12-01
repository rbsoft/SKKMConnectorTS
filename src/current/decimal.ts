const maxCoefficient = (1n << 96n) - 1n;

// System.Decimal uses a 96-bit coefficient and a scale between 0 and 28.
function parseDecimal(text: string): string | null {
    const match = /^([+-]?)(\d*)(?:\.(\d*))?(?:e([+-]?\d+))?$/i.exec(
        text.trim(),
    );
    if (!match || !(match[2] || match[3])) return null;
    const fraction = match[3] ?? "";
    const digits = (match[2] + fraction).replace(/^0+/, "");
    let scale = fraction.length - Number(match[4] ?? 0);
    if (digits && digits.length - scale > 29) return null;
    if (!digits || scale - digits.length > 28) {
        const places = Math.max(0, Math.min(28, scale));
        return places ? "0." + "0".repeat(places) : "0";
    }
    const coefficient = BigInt(digits) * 10n ** BigInt(Math.max(0, -scale));
    scale = Math.max(0, scale);
    let drop = Math.max(0, scale - 28, digits.length - 29);
    while (drop <= scale) {
        const divisor = 10n ** BigInt(drop);
        const kept = coefficient / divisor;
        const twiceRemainder = (coefficient % divisor) * 2n;
        const roundUp =
            twiceRemainder > divisor ||
            (twiceRemainder === divisor && kept % 2n !== 0n);
        const rounded = kept + (roundUp ? 1n : 0n);
        if (rounded <= maxCoefficient) {
            const places = scale - drop;
            const value = String(rounded).padStart(places + 1, "0");
            const sign = match[1] === "-" && rounded !== 0n ? "-" : "";
            return (
                sign +
                (places
                    ? value.slice(0, -places) + "." + value.slice(-places)
                    : value)
            );
        }
        drop++;
    }
    return null;
}

export class Decimal {
    readonly #text: string;
    constructor(text: string) {
        const parsed = parseDecimal(text);
        if (parsed === null)
            throw new RangeError(
                "Значение находится вне диапазона Decimal: " + text,
            );
        this.#text = parsed;
    }
    toString() {
        return this.#text;
    }
}
export type DecimalValue = number | Decimal;

function numberText(value: number): string {
    // A JS number is a binary double. Use 15 significant digits for fractional inputs.
    const text = Number.isSafeInteger(value)
        ? String(value)
        : String(Number(value.toPrecision(15)));
    const parsed = parseDecimal(text);
    if (parsed === null)
        throw new RangeError(
            "Значение находится вне диапазона Decimal: " + value,
        );
    return parsed;
}

export function readDecimal(text: string): DecimalValue {
    const parsed = parseDecimal(text);
    if (parsed === null) return 0;
    const numeric = Number(parsed);
    // Converting Decimal.MaxValue to double can round outside the Decimal range.
    const roundTrip = Number.isSafeInteger(numeric)
        ? String(numeric)
        : String(Number(numeric.toPrecision(15)));
    return parseDecimal(roundTrip) === parsed ? numeric : new Decimal(parsed);
}

export function integerValue(text: string, bits: 32 | 64): bigint {
    const decimal = parseDecimal(text) ?? "0";
    const value = BigInt(decimal.split(".")[0]!);
    if (BigInt.asIntN(bits, value) !== value)
        throw new RangeError("Переполнение Int" + bits);
    return value;
}

export function enumInteger(text: string): number | null {
    if (!/^[+-]?\d+$/.test(text.trim())) return null;
    const value = Number(text);
    return value >= -2147483648 && value <= 2147483647 ? value : null;
}

// Emit Decimal as a JSON number on all supported runtimes, including Node 18.
export function encodeBody(value: unknown): string {
    if (value instanceof Decimal) return value.toString();
    if (typeof value === "number") return numberText(value);
    if (Array.isArray(value))
        return (
            "[" + value.map((item) => encodeBody(item ?? null)).join(",") + "]"
        );
    if (value !== null && typeof value === "object") {
        const fields = Object.entries(value).filter(([, item]) => item != null);
        return (
            "{" +
            fields
                .map(
                    ([key, item]) =>
                        JSON.stringify(key) + ":" + encodeBody(item),
                )
                .join(",") +
            "}"
        );
    }
    return JSON.stringify(value);
}
