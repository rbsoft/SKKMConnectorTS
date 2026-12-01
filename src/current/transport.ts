import { encodeBody } from "./decimal.js";
import { decodeHTML } from "entities";
import { JsonValue, day, minDate } from "./json.js";
import { ResponseReader } from "./response.js";

type Reader = (result: JsonValue) => void;

function authority(address: string) {
    const value = address.trim();
    const match = /^(.*):\s*([+-]?\d+)$/.exec(value);
    if (match && Number(match[2]) > 0 && Number(match[2]) <= 65535)
        return (match[1] || "localhost") + ":" + Number(match[2]);
    return (value || "localhost") + ":4398";
}
function errorText(body: string) {
    if (body.trimStart().startsWith("{")) {
        try {
            return JsonValue.parse(body.trimStart()).Str("Description");
        } catch {
            return "";
        }
    }
    const paragraph = /<p>([\s\S]*?)<\/p>/i.exec(body)?.[1] ?? "";
    const decoded = decodeHTML(paragraph);
    return (/"([^"]*)"/.exec(decoded)?.[1] ?? decoded).trim();
}
export class Transport extends ResponseReader {
    private active: AbortController | null = null;
    private disposed = false;
    protected ok = false;
    /** Отменяет текущий HTTP-запрос к серверу ККМ. */
    Cancel() {
        this.active?.abort();
    }
    /** Освобождает HTTP-соединение с сервером ККМ. После этого экземпляр использовать нельзя. */
    Dispose() {
        this.disposed = true;
        this.Cancel();
    }
    protected escape(value: string) {
        return encodeURIComponent(value).replace(
            /[!'()*]/g,
            (c) => "%" + c.charCodeAt(0).toString(16).toUpperCase(),
        );
    }
    protected get deviceQuery() {
        return "device=" + this.escape(this.DeviceName);
    }
    protected get idQuery() {
        return "id=" + this.escape(this.DocId);
    }
    protected async Call(
        method: string,
        path: string,
        body: object | null = null,
        read?: Reader,
    ): Promise<boolean> {
        const controller = new AbortController();
        this.active = controller;
        try {
            const response = await this.send(
                method,
                path,
                body,
                controller.signal,
            );
            this.resetResponse();
            this.ok = response.Bool("Success");
            this.ErrorCode = response.Int("Code");
            this.ErrorDescription = response.Str("Description");
            const result = response.Get("Result");
            this.reportValues(result);
            if (result.Exists()) read?.(result);
            this.docIdFromResponse = true;
            return this.ok;
        } finally {
            if (this.active === controller) this.active = null;
        }
    }
    private async send(
        method: string,
        path: string,
        body: object | null,
        signal: AbortSignal,
    ) {
        const fail = (Code: number, Description: string) =>
            JsonValue.parse(
                JSON.stringify({ Success: false, Code, Description }),
            );
        if (this.disposed)
            return fail(-1, "Коннектор закрыт. Создайте новый SkkmConnector.");
        const host = authority(this.Address);
        const headers: Record<string, string> = {
            api_key: this.Token,
            terminalId: this.TerminalId,
        };
        const init: RequestInit = { method, headers, signal };
        if (body !== null) {
            headers["Content-Type"] = "application/json; charset=utf-8";
            init.body = encodeBody(body);
        }
        try {
            const response = await fetch(
                "http://" + host + "/PrintService/api/v4/" + path,
                init,
            );
            const text = await response.text();
            const status = response.status;
            const detail: Record<number, string> = {
                401: " Авторизация не пройдена.",
                404: " Ресурс не найден на сервере.",
                500: " Сбой на сервере.",
            };
            const message =
                host + " Код ошибки: " + status + "." + (detail[status] ?? "");
            if (status !== 200) return fail(status, errorText(text) || message);
            if (!text.trim()) return fail(0, "");
            try {
                const result = JsonValue.parse(text);
                if (result.isObject) return result;
            } catch {}
            return fail(status, message + " Некорректный ответ сервера.");
        } catch (error) {
            return signal.aborted
                ? fail(-3, "Запрос отменён")
                : fail(
                      -1,
                      "Ошибка соединения: " +
                          (error instanceof Error
                              ? error.message
                              : String(error)),
                  );
        }
    }
    protected PostTask(path: string, body: object) {
        return this.Call("POST", path, body, (r) => {
            if (this.ok) this.DocId = r.Text();
        });
    }
    protected GetDocument(
        path: string,
        read: Reader = (r) => this.ReadDocument(r),
    ) {
        return this.Call("GET", path + "?" + this.idQuery, null, read);
    }
    protected GetReportList(path: string, read?: Reader) {
        let query = this.deviceQuery;
        if (+this.FromDate !== +minDate())
            query += "&from=" + day(this.FromDate);
        if (+this.ToDate !== +minDate()) query += "&to=" + day(this.ToDate);
        if (this.ShiftNumber > 0) query += "&shift=" + this.ShiftNumber;
        if (this.IsProcessed !== null)
            query += "&isProcessed=" + this.IsProcessed;
        return this.Call("GET", path + "?" + query, null, read);
    }
}
