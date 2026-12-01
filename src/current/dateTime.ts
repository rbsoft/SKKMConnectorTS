type DateKind = "unspecified" | "utc" | "local";

export function day(date: Date) {
    return [
        String(date.getFullYear()).padStart(4, "0"),
        String(date.getMonth() + 1).padStart(2, "0"),
        String(date.getDate()).padStart(2, "0"),
    ].join("-");
}

/** Date со стонаносекундной точностью DateTime и видом времени для обмена с сервером. */
export class ConnectorDateTime extends Date {
    readonly #initialTime: number;
    constructor(
        time: number,
        readonly kind: DateKind,
        private readonly extraTicks = 0,
    ) {
        super(time);
        this.#initialTime = time;
    }
    private fraction() {
        const tail = this.getTime() === this.#initialTime ? this.extraTicks : 0;
        return (
            String(this.getMilliseconds()).padStart(3, "0") +
            String(tail).padStart(4, "0")
        ).replace(/0+$/, "");
    }
    override toISOString() {
        const fraction = this.fraction();
        return super
            .toISOString()
            .replace(/\.\d{3}Z$/, (fraction ? "." + fraction : "") + "Z");
    }
    toWireString() {
        if (this.kind === "utc") return this.toISOString();
        const fraction = this.fraction();
        let text =
            day(this) +
            "T" +
            this.toTimeString().slice(0, 8) +
            (fraction ? "." + fraction : "");
        if (this.kind === "local") {
            const offset = this.getTimezoneOffset(),
                minutes = Math.abs(offset);
            text +=
                (offset > 0 ? "-" : "+") +
                String(Math.floor(minutes / 60)).padStart(2, "0") +
                ":" +
                String(minutes % 60).padStart(2, "0");
        }
        return text;
    }
    override toJSON() {
        return this.toWireString();
    }
}
export function minDate() {
    return new ConnectorDateTime(
        new Date("0001-01-01T00:00:00").getTime(),
        "unspecified",
    );
}

function parseDate(
    text: string,
    fromServer: boolean,
): ConnectorDateTime | null {
    text = text
        .trim()
        .replace(
            /^(\d{4})(\d\d)(\d\d)(\d\d)(\d\d)(\d\d)$/,
            "$1-$2-$3T$4:$5:$6",
        );
    const iso =
        /^(\d{4})-(\d\d)-(\d\d)(?:[T ](\d\d):(\d\d)(?::(\d\d)(?:\.(\d+))?)?(Z|[+-]\d\d:\d\d)?)?$/i.exec(
            text,
        );
    if (!iso) {
        if (!fromServer || !/\D/.test(text)) return null;
        const time = Date.parse(text);
        return Number.isFinite(time)
            ? new ConnectorDateTime(time, "unspecified")
            : null;
    }
    const year = Number(iso[1]),
        month = Number(iso[2]),
        date = Number(iso[3]);
    const leap = year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0);
    if (
        !year ||
        month < 1 ||
        month > 12 ||
        date < 1 ||
        date >
            [31, leap ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][
                month - 1
            ]! ||
        Number(iso[4] ?? 0) > 23 ||
        Number(iso[5] ?? 0) > 59 ||
        Number(iso[6] ?? 0) > 59
    )
        return null;
    const zone = iso[8] ?? "";
    const fraction = iso[7] ?? "";
    const ticks =
        Number(fraction.slice(0, 7).padEnd(7, "0")) +
        (Number(fraction[7] ?? 0) >= 5 ? 1 : 0);
    const whole =
        text.slice(0, 10) +
        "T" +
        (iso[4] ?? "00") +
        ":" +
        (iso[5] ?? "00") +
        ":" +
        (iso[6] ?? "00");
    const time = Date.parse(whole + zone) + Math.floor(ticks / 10000);
    if (!Number.isFinite(time)) return null;
    const kind = !zone
        ? "unspecified"
        : !fromServer && zone.toUpperCase() === "Z"
          ? "utc"
          : "local";
    return new ConnectorDateTime(time, kind, ticks % 10000);
}
export function readDate(text: string) {
    return parseDate(text, true) ?? minDate();
}
export function wireDate(value: Date | string) {
    if (value instanceof ConnectorDateTime) return value.toWireString();
    if (typeof value === "string") {
        const date = parseDate(value, false);
        if (!date) throw new RangeError("Некорректная дата: " + value);
        return date.toWireString();
    }
    return new ConnectorDateTime(value.getTime(), "utc").toWireString();
}
