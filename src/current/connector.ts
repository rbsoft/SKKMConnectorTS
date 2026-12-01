import * as E from "./enums.js";
import { DeviceListResponse } from "./models.js";
import { Transport } from "./transport.js";
export class SkkmConnector extends Transport {
    /** Проверка доступности сервера ККМ. Не требует передачи ключа доступа (api_key). */
    Ping(): Promise<boolean> {
        return this.Call("GET", "ping", null, (r) => {
            this.Product = r.Str("product");
            this.ServerVersion = r.Str("version");
        });
    }
    /** Версия сервера ККМ. */
    GetVersion(): Promise<boolean> {
        return this.Call(
            "GET",
            "version",
            null,
            (r) => (this.ServerVersion = r.Str("ServerVersion")),
        );
    }
    /** Получение списка зарегистрированных ККТ. */
    GetDeviceList(): Promise<boolean> {
        return this.Call(
            "GET",
            "kkt/list",
            null,
            (r) =>
                (this.DeviceList = r.Items().map((d) =>
                    Object.assign(new DeviceListResponse(), {
                        DeviceName: d.Str("DeviceName"),
                        Driver:
                            d.Enum<E.DeviceType>("Driver") ??
                            (0 as E.DeviceType),
                        Pool: d.Str("Pool"),
                        DeviceStatusDescription: d.Str(
                            "DeviceStatusDescription",
                        ),
                    }),
                )),
        );
    }
    /** Список касс в пуле (сервер возвращает имена касс). */
    async GetDeviceListByPool(): Promise<boolean> {
        const ok = await this.Call(
            "GET",
            `kkt/list/byPool?pool=${this.escape(this.Pool)}`,
            null,
            (r) =>
                (this.DeviceList = r
                    .Items()
                    .map((name) =>
                        Object.assign(new DeviceListResponse(), {
                            DeviceName: name.Text(),
                        }),
                    )),
        );
        if (ok && this.DeviceList.length == 0) {
            this.ErrorCode = 400;
            this.ErrorDescription = "Пул пустой, либо нет такого пула!";
            return false;
        }
        return ok;
    }
    /** Получение подробной информации об устройстве ККТ. */
    GetKktInfo(): Promise<boolean> {
        return this.Call("GET", `kkt?${this.deviceQuery}`, null, (r) =>
            this.ReadKktInfo(r),
        );
    }
    /** Получение расширенного статуса ККТ. */
    GetStatus(): Promise<boolean> {
        return this.Call("GET", `kkt/status?${this.deviceQuery}`, null, (r) =>
            this.ReadStatus(r),
        );
    }
    /** Получение краткого статуса смены и очереди ОФД. */
    GetShiftStatus(): Promise<boolean> {
        return this.Call(
            "GET",
            `kkt/shift/status?${this.deviceQuery}`,
            null,
            (r) => {
                this.ShiftNumber = r.Int("ShiftNumber");
                this.CheckNumber = r.Int("CheckNumber");
                this.ShiftState = r.Enum<E.ShiftState>("ShiftState");
                this.ReadBacklog(r.Get("Backlog"));
            },
        );
    }
    /** Получение максимальной ширины строки чека устройства. */
    GetLineLength(): Promise<boolean> {
        return this.Call(
            "GET",
            `kkt/lineLength?${this.deviceQuery}`,
            null,
            (r) => {
                this.DeviceLineLength = r.Int("LineLength");
                this.DeviceLineLengthPixels = r.Int("LineLengthPixels");
            },
        );
    }
    /** Получение счётчиков за смену. */
    GetTotals(): Promise<boolean> {
        return this.Call(
            "GET",
            `kkt/counters/shift?${this.deviceQuery}`,
            null,
            (r) => {
                this.ReadShiftTotal(r);
                this.ShiftNumber = r.IntOr("ShiftNumber", this.ShiftNumber);
                if (r.Get("CashDrawer").Exists())
                    this.CashBalance = r.Get("CashDrawer").Dec("Sum");
            },
        );
    }
    /** Получение необнуляемых (накопительных) счётчиков ККТ. */
    GetOverall(): Promise<boolean> {
        return this.Call(
            "GET",
            `kkt/counters/overall?${this.deviceQuery}`,
            null,
            (r) => {
                this.Counter = this.ReadCounters(r.Get("Counters"));
                this.NonZeroSum = r.Get("Counters").Get("Sales").Dec("Sum");
                if (r.Get("CashDrawer").Exists())
                    this.CashAmount = r.Get("CashDrawer").Dec("Sum");
            },
        );
    }
    /** Открытие кассовой смены. */
    OpenShift(): Promise<boolean> {
        return this.Call("POST", "shift/open", this.CheckBase(), (r) =>
            this.ReadOpenShift(r),
        );
    }
    /** Асинхронное открытие смены. */
    OpenShiftAsync(): Promise<boolean> {
        return this.PostTask("shift/open/async", this.CheckBase());
    }
    /** Закрытие кассовой смены (Z-отчёт). */
    CloseShift(): Promise<boolean> {
        return this.Call("POST", "shift/z", this.CheckBase(), (r) =>
            this.ReadCloseShift(r),
        );
    }
    /** Асинхронное закрытие смены. */
    CloseShiftAsync(): Promise<boolean> {
        return this.PostTask("shift/z/async", this.CheckBase());
    }
    /** Формирование X-отчёта (без закрытия смены). */
    ReportX(): Promise<boolean> {
        return this.Call("POST", "shift/x", this.CheckBase(), (r) =>
            this.ReadReport(r),
        );
    }
    /** Асинхронный X-отчёт. */
    ReportXAsync(): Promise<boolean> {
        return this.PostTask("shift/x/async", this.CheckBase());
    }
    /** Формирование отчёта о текущем состоянии расчётов. */
    ReportSettlement(): Promise<boolean> {
        return this.Call("POST", "report/settlement", this.CheckBase(), (r) =>
            this.ReadReport(r),
        );
    }
    /** Асинхронный отчёт о состоянии расчётов. */
    ReportSettlementAsync(): Promise<boolean> {
        return this.PostTask("report/settlement/async", this.CheckBase());
    }
    /** Возвращает результат открытия смены по идентификатору документа (docId). */
    GetOpenShiftResult(): Promise<boolean> {
        return this.GetDocument("shift/open");
    }
    /** Возвращает Z-отчёт по идентификатору документа (docId). */
    GetCloseShiftResult(): Promise<boolean> {
        return this.GetDocument("shift/z");
    }
    /** Возвращает X-отчёт по идентификатору документа (docId). */
    GetReportXResult(): Promise<boolean> {
        return this.GetDocument("shift/x");
    }
    /** Возвращает отчёт о состоянии расчётов по идентификатору документа (docId). */
    GetReportSettlementResult(): Promise<boolean> {
        return this.GetDocument("report/settlement");
    }
    /** Список открытий смен. Обязателен DeviceName; FromDate/ToDate/ShiftNumber/IsProcessed — по желанию. */
    GetOpenShiftList(): Promise<boolean> {
        return this.GetReportList("shift/open/list");
    }
    /** Список Z-отчётов. Обязателен DeviceName; FromDate/ToDate/ShiftNumber/IsProcessed — по желанию. */
    GetCloseShiftList(): Promise<boolean> {
        return this.GetReportList("shift/z/list");
    }
    /** Список X-отчётов. Обязателен DeviceName; FromDate/ToDate/ShiftNumber/IsProcessed — по желанию. */
    GetReportXList(): Promise<boolean> {
        return this.GetReportList("shift/x/list");
    }
    /** Список отчётов о состоянии расчётов. Обязателен DeviceName; FromDate/ToDate/ShiftNumber/IsProcessed — по желанию. */
    GetReportSettlementList(): Promise<boolean> {
        return this.GetReportList("report/settlement/list");
    }
    /** Печать кассового чека. */
    PrintCheck(): Promise<boolean> {
        return this.Call("POST", "check", this.CheckBody(), (r) =>
            this.ReadFiscalResult(r),
        );
    }
    /** Асинхронно поставить фискальный чек в очередь печати. */
    PrintCheckAsync(): Promise<boolean> {
        return this.PostTask("check/async", this.CheckBody());
    }
    /** Возвращает результат операции по идентификатору документа (docId). */
    GetCheck(): Promise<boolean> {
        return this.GetDocument("check");
    }
    /** Список чеков. Обязателен DeviceName; FromDate/ToDate/ShiftNumber/IsProcessed — по желанию. */
    GetCheckList(): Promise<boolean> {
        return this.GetReportList("check/list", (r) => this.ReadCheckList(r));
    }
    /** Получение фискального признака (ФП) по номеру фискального документа (ФД). */
    GetFiscalSign(): Promise<boolean> {
        return this.Call(
            "GET",
            `check/fiscalSign?docNumber=${this.CheckNumber}&${this.deviceQuery}`,
            null,
            (r) => {
                if (this.ok) this.FiscalSign = r.Text();
            },
        );
    }
    /** Печать копии чека по идентификатору документа. */
    PrintCheckCopy(): Promise<boolean> {
        return this.Call("POST", "check/copy", {
            DeviceName: this.DeviceName,
            DocId: this.DocId,
        });
    }
    /** Печать копии последнего чека. */
    PrintCheckCopyLast(): Promise<boolean> {
        return this.Call("POST", `check/copy/last?${this.deviceQuery}`);
    }
    /** Печать чека коррекции для ФФД 1.2. */
    PrintCheckCorrection120(): Promise<boolean> {
        return this.Call("POST", "correction120", this.CheckBody(), (r) =>
            this.ReadFiscalResult(r),
        );
    }
    /** Асинхронно печатает чек коррекции для ФФД 1.2. */
    PrintCheckCorrection120Async(): Promise<boolean> {
        return this.PostTask("correction120/async", this.CheckBody());
    }
    /** Печать чека коррекции для ФФД 1.0.5. */
    PrintCheckCorrection105(): Promise<boolean> {
        return this.Call(
            "POST",
            "correction105",
            this.Correction105Body(),
            (r) => this.ReadFiscalResult(r),
        );
    }
    /** Асинхронно ставит печать чека коррекции для ФФД 1.0.5. */
    PrintCheckCorrection105Async(): Promise<boolean> {
        return this.PostTask("correction105/async", this.Correction105Body());
    }
    /** Возвращает чек коррекции ФФД 1.2 по идентификатору документа (docId). */
    GetCorrection120(): Promise<boolean> {
        return this.GetDocument("correction120");
    }
    /** Список чеков коррекции ФФД 1.2. Обязателен DeviceName; FromDate/ToDate/ShiftNumber/IsProcessed — по желанию. */
    GetCorrection120List(): Promise<boolean> {
        return this.GetReportList("correction120/list", (r) =>
            this.ReadCheckList(r),
        );
    }
    /** Возвращает чек коррекции ФФД 1.0.5 по идентификатору документа (docId). */
    GetCorrection105(): Promise<boolean> {
        return this.GetDocument("correction105");
    }
    /** Список чеков коррекции ФФД 1.0.5. Обязателен DeviceName; FromDate/ToDate/ShiftNumber/IsProcessed — по желанию. */
    GetCorrection105List(): Promise<boolean> {
        return this.GetReportList("correction105/list", (r) =>
            this.ReadCheckList(r),
        );
    }
    /** Регистрация операции внесения наличных в денежный ящик. */
    CashIn(): Promise<boolean> {
        return this.Call("POST", "cashin", this.CashBody(), (r) =>
            this.ReadCashDocument(r),
        );
    }
    /** Асинхронное внесение наличных. */
    CashInAsync(): Promise<boolean> {
        return this.PostTask("cashin/async", this.CashBody());
    }
    /** Регистрация операции выемки наличных из денежного ящика. */
    CashOut(): Promise<boolean> {
        return this.Call("POST", "cashout", this.CashBody(), (r) =>
            this.ReadCashDocument(r),
        );
    }
    /** Асинхронная выемка наличных. */
    CashOutAsync(): Promise<boolean> {
        return this.PostTask("cashout/async", this.CashBody());
    }
    /** Возвращает результат операции внесения наличных по идентификатору операции (docId). */
    GetCashIn(): Promise<boolean> {
        return this.GetDocument("cashin", (r) => this.ReadCashDocument(r));
    }
    /** Список внесений. Обязателен DeviceName; FromDate/ToDate/ShiftNumber/IsProcessed — по желанию. */
    GetCashInList(): Promise<boolean> {
        return this.GetReportList("cashin/list");
    }
    /** Возвращает результат операции выемки наличных по идентификатору операции (docId). */
    GetCashOut(): Promise<boolean> {
        return this.GetDocument("cashout", (r) => this.ReadCashDocument(r));
    }
    /** Список выемок. Обязателен DeviceName; FromDate/ToDate/ShiftNumber/IsProcessed — по желанию. */
    GetCashOutList(): Promise<boolean> {
        return this.GetReportList("cashout/list");
    }
    /** Открытие денежного ящика. */
    OpenCashdrawer(): Promise<boolean> {
        return this.Call("POST", "cash/open", this.CheckBase(), (r) =>
            this.ReadDocument(r),
        );
    }
    /** Получение остатка наличных в денежном ящике. */
    GetCash(): Promise<boolean> {
        return this.Call(
            "GET",
            `cash?${this.deviceQuery}`,
            null,
            (r) => (this.CashBalance = r.Dec("Sum")),
        );
    }
    /** Печать нефискального документа. */
    PrintSlip(): Promise<boolean> {
        return this.Call("POST", "slip", this.SlipBody(), (r) =>
            this.ReadDocument(r),
        );
    }
    /** Асинхронно поставить нефискальный документ в очередь печати. */
    PrintSlipAsync(): Promise<boolean> {
        return this.PostTask("slip/async", this.SlipBody());
    }
    /** Получение слипа по идентификатору документа. */
    GetSlip(): Promise<boolean> {
        return this.GetDocument("slip");
    }
    /** Список слипов. Обязателен DeviceName; FromDate/ToDate/ShiftNumber/IsProcessed — по желанию. */
    GetSlipList(): Promise<boolean> {
        return this.GetReportList("slip/list");
    }
    /** Открытие сессии регистрации (проверки) кодов маркировки на ККТ. */
    OpenSessionRegistrationKM(): Promise<boolean> {
        return this.Call("POST", "marking/session/open", {
            DeviceName: this.DeviceName,
        });
    }
    /** Закрытие сессии регистрации (проверки) кодов маркировки на ККТ. */
    CloseSessionRegistrationKM(): Promise<boolean> {
        return this.Call("POST", "marking/session/close", {
            DeviceName: this.DeviceName,
        });
    }
    private newGuid() {
        const crypto = globalThis.crypto;
        if (typeof crypto?.randomUUID === "function")
            return crypto.randomUUID();
        const bytes = new Uint8Array(16);
        if (typeof crypto?.getRandomValues === "function")
            crypto.getRandomValues(bytes);
        else
            for (let i = 0; i < 16; i++)
                bytes[i] = Math.floor(Math.random() * 256);
        bytes[6] = (bytes[6]! & 15) | 64;
        bytes[8] = (bytes[8]! & 63) | 128;
        const hex = Array.from(bytes, (b) =>
            b.toString(16).padStart(2, "0"),
        ).join("");
        return [
            hex.slice(0, 8),
            hex.slice(8, 12),
            hex.slice(12, 16),
            hex.slice(16, 20),
            hex.slice(20),
        ].join("-");
    }
    /** Локальная проверка кода маркировки на ККТ (ФФД 1.2). Код запроса (Guid) каждый раз новый. */
    RequestKM(): Promise<boolean> {
        this.Guid = this.newGuid();
        return this.Call(
            "POST",
            "marking/km/request",
            this.RequestKmBody(),
            (r) => this.ReadRequestKm(r),
        );
    }
    /** Получение результата проверки кода маркировки в ОИСМ. */
    GetProcessingKMResult(): Promise<boolean> {
        return this.Call(
            "GET",
            `marking/km/result?${this.deviceQuery}`,
            null,
            (r) => this.ReadProcessingKm(r),
        );
    }
    /** Подтверждение, будет ли ранее проверенный код маркировки фактически включён в документ реализации. Действительно только в рамках открытой сессии регистрации. */
    ConfirmKM(): Promise<boolean> {
        return this.Call("POST", "marking/km/confirm", {
            DeviceName: this.DeviceName,
            GUID: this.Guid,
            ConfirmationType: this.ConfirmationType,
        });
    }
    private codeList() {
        return this.Codes.split(/[,\r\n]/)
            .map((code) => code.trim())
            .filter(Boolean);
    }
    /** Проверка кода маркировки через внешний сервис. */
    VerifyMarking(): Promise<boolean> {
        return this.Call(
            "POST",
            "marking/km/verify",
            { DeviceName: this.DeviceName, Codes: this.codeList() },
            (r) => this.ReadMarkingVerify(r),
        );
    }
    /** Проверка кода маркировки через ТС ПИоТ. */
    VerifyMarkingTsPiot(): Promise<boolean> {
        return this.Call(
            "POST",
            "marking/km/tspiot/verify",
            { DeviceName: this.DeviceName, Codes: this.codeList() },
            (r) => this.ReadMarkingVerify(r),
        );
    }
    /** Проверка кода маркировки через ЛМ ЧЗ. */
    VerifyMarkingLmcz(): Promise<boolean> {
        return this.Call(
            "POST",
            "marking/km/lmcz/verify",
            { DeviceName: this.DeviceName, Codes: this.codeList() },
            (r) => this.ReadMarkingVerify(r),
        );
    }
    /** Возвращает статус выполнения задания по идентификатору документа (docId). */
    GetTaskStatus(): Promise<boolean> {
        return this.Call("GET", `task/status?${this.idQuery}`, null, (r) => {
            this.DateTime = r.Date("Date");
            this.SentToPrint = r.Enum<E.QueueTaskStatus>("SentToPrint");
            this.NumberInQueue = r.Int("NumberInQueue");
            this.QueueSize = r.Int("QueueSize");
            this.TaskType = r.Enum<E.CheckType>("TaskType");
            this.PoolId = r.Str("PoolId");
            this.ResultCode = r.Int("ResultCode");
            this.ResultDescription = r.Str("ResultDescription");
            this.ReadHeader(r.Get("DocumentHeader"));
            this.DeviceSerialNumber = r
                .Get("DocumentHeader")
                .Str("SerialNumber");
            this.FnSerialNumber = r.Get("DocumentHeader").Str("Fn");
            this.FiscalSign = r.StrOr("FiscalSign", this.FiscalSign);
            this.CheckNumber = r.IntOr("DocNumber", this.CheckNumber);
            this.ShiftNumber = r.IntOr("ShiftNumber", this.ShiftNumber);
            this.DocId = r.StrOr("DocId", this.DocId);
            this.DeviceName = r.StrOr("DeviceName", this.DeviceName);
            if (r.Get("DocumentHeader").Get("Cashier").Exists())
                this.CashierName = r.Get("DocumentHeader").Str("Cashier");
        });
    }
    /** Состояние задания в очереди. В ReportValues девять строк статуса, не весь JSON задания. */
    GetQueueTask(): Promise<boolean> {
        return this.Call(
            "GET",
            `queue/task?taskId=${this.escape(this.DocId)}`,
            null,
            (r) => this.ReadQueueTask(r),
        );
    }
}
