import { enumInteger, type DecimalValue } from "./decimal.js";
import * as E from "./enums.js";
import * as M from "./models.js";
import { JsonValue, day, minDate } from "./json.js";
import { RequestBuilder } from "./requests.js";
import { descriptions } from "./descriptions.js";
const reportEnums: Record<string, Record<number, string>> = {
    shiftstate: E.ShiftState,
    tasktype: E.CheckType,
    paymenttype: E.CheckType,
    senttoprint: E.QueueTaskStatus,
    deviceclass: E.DeviceClass,
    timezone: E.CheckTimeZone,
    driver: E.DeviceType,
    licensestatus: E.LicenseStatus,
    confirmationtype: E.KmConfirmationType,
    plannedstatus: E.MarkingPlannedStatus,
    paymentmethod: E.ElectronicPaymentMethod,
    signcalculationobject: E.SignCalculationObject,
    signmethodcalculation: E.SignMethodCalculation,
    measureofquantity: E.MeasureOfQuantity,
    agentsign: E.AgentType,
    signsubjectcalculationagent: E.AgentType,
    taxvariant: E.TaxSystem,
    taxtype: E.TaxSystem,
    linestyle: E.LineStyle,
};

function reportRow(key: string, field: JsonValue) {
    const leaf = key.split(" ").at(-1)!.toLowerCase();
    const display =
        typeof field.value === "number" &&
        /^[+-]?\d+$/.test(field.Text()) &&
        Object.hasOwn(reportEnums, leaf)
            ? reportEnums[leaf]?.[field.value]
            : undefined;
    return Object.assign(new M.ReportValue(), {
        Key: key,
        Value: display ?? field.Text(),
        Description: Object.hasOwn(descriptions, leaf)
            ? descriptions[leaf]!
            : "",
    });
}
export class ResponseReader extends RequestBuilder {
    protected reportValues(result: JsonValue) {
        const visit = (key: string, value: JsonValue) => {
            if (value.isObject || value.isArray) {
                for (const [name, child] of value.entries()) {
                    const part = value.isArray ? "[" + name + "]" : name;
                    visit(key ? key + " " + part : part, child);
                }
            } else if (key) this.ReportValues.push(reportRow(key, value));
        };
        visit("", result);
    }
    protected ReadCheckList(result: JsonValue) {
        this.ReportValues = [];
        for (const [i, row] of result.Items().entries()) {
            this.ReportValues.push(
                Object.assign(new M.ReportValue(), {
                    Key: "Чек " + (i + 1),
                }),
            );
            for (const [key, v] of row.entries())
                this.ReportValues.push(reportRow(key, v));
        }
    }
    private QueueRow(Key: string, Value: string, Description: string) {
        return Object.assign(new M.ReportValue(), { Key, Value, Description });
    }
    private OptionalInt(e: JsonValue, name: string) {
        return typeof e.Get(name).value === "number" ? e.Int(name) : null;
    }
    private OptionalBool(e: JsonValue, name: string) {
        return typeof e.Get(name).value === "boolean" ? e.Bool(name) : null;
    }
    private Raw(e: JsonValue, name: string) {
        const field = e.Get(name);
        return field.isObject || field.isArray ? field.raw : field.Text();
    }
    private Pay(e: JsonValue, stored: string, request: string) {
        return e.Dec(e.Get(stored).Exists() ? stored : request);
    }
    private TaxSum(e: JsonValue, name: string, current: DecimalValue | null) {
        return e.Get(name).Exists() ? e.Dec(name) : current;
    }
    protected ReadDevice(d: JsonValue) {
        if (!d.Exists()) return;
        this.DeviceModel = d.Str("Model");
        this.DeviceSerialNumber = d.Str("SerialNumber");
        this.DeviceFirmwareVersion = d.Str("FirmwareVersion");
        this.DeviceConfigurationVersion = d.Str("ConfigurationVersion");
        this.DeviceFfdVersion = d.Str("FfdVersion");
        this.DeviceFnFfdVersion = d.Str("FnFfdVersion");
        this.DeviceClass = d.Enum<E.DeviceClass>("DeviceClass");
        this.DeviceTimeZone = d.Enum<E.CheckTimeZone>("TimeZone");
        this.DeviceIsFiscal = d.Bool("IsFiscal");
        this.KktLicenses = d
            .Get("KktLicenses")
            .Items()
            .map((l) =>
                Object.assign(new M.KktLicense(), {
                    Number: l.Int("Number"),
                    Name: l.Str("Name"),
                    ValidFrom: l.Date("ValidFrom"),
                    ValidUntil: l.Date("ValidUntil"),
                    UnitVersion: l.Str("UnitVersion"),
                    Description: l.Str("Description"),
                    IsActive: l.Bool("IsActive"),
                }),
            );

        // Ширину строки в GetKktInfo присылает и статус ККТ — нулём из устройства не затираем.
        this.DeviceLineLength = d.IntOr("LineLength", this.DeviceLineLength);
        this.DeviceLineLengthPixels = d.IntOr(
            "LineLengthPixels",
            this.DeviceLineLengthPixels,
        );
    }
    protected ReadStatus(s: JsonValue) {
        this.ShiftNumber = s.Int("ShiftNumber");
        this.CheckNumber = s.Int("DocNumber");
        this.CheckNumberInShift = s.Int("DocNumberInShift");
        this.IsShiftOpened = s.Bool("IsShiftOpened");
        this.IsShiftExpired = s.Bool("IsShiftExpired");
        if (this.IsShiftExpired) this.ShiftState = E.ShiftState.Expired;
        else if (this.IsShiftOpened) this.ShiftState = E.ShiftState.Opened;
        else this.ShiftState = E.ShiftState.Closed;
        this.CashBalance = s.Dec("CashSum");
        this.TotalSum = s.Dec("TotalSum");
        this.OpenShiftDate = s.DateOrNull("OpenShiftTime");
        this.ServerTime = s.Date("ComputerTime");
        this.DeviceTime = s.Date("DeviceTime");
        this.DeviceLineLength = s.Int("LineLength");
        this.DeviceLineLengthPixels = s.Int("LineLengthPixels");
        this.DeviceIsFiscal = s.Bool("IsFiscal");
        this.IsFnPresent = s.Bool("IsFnPresent");
        this.IsFnError = s.Bool("IsFnError");
        this.IsIsmDisconnected = s.Bool("IsIsmDisconnected");
        this.IsOfdDisconnected = s.Bool("IsOfdDisconnected");
        this.IsDrawerOpened = s.Bool("IsDrawerOpened");
        this.IsCheckPaperPresent = s.Bool("IsCheckPaperPresent");
        this.IsControlPaperPresent = s.Bool("IsControlPaperPresent");
        this.ErrorCodeDescription = s.Str("ErrorCodeDescription");
        if (s.Get("ErrorCode").Exists()) this.ErrorCode = s.Int("ErrorCode");
        this.LicenseStatus = s.Enum<E.LicenseStatus>("LicenseStatus");
        this.ReadWarnings(s.Get("Warnings"));
        this.ReadBacklog(s.Get("Backlog"));
    }
    protected ReadWarnings(w: JsonValue) {
        if (!w.Exists()) return;
        this.FnWarningsIsCriticalError = w.Bool("CriticalError");
        this.FnWarningsIsMemoryOverflow = w.Bool("MemoryOverflow");
        this.FnWarningsIsNeedReplacement = w.Bool("NeedReplacement");
        this.FnWarningsIsOfdTimeout = w.Bool("OfdTimeout");
        this.FnWarningsIsResourceExhausted = w.Bool("ResourceExhausted");
    }
    protected ReadBacklog(b: JsonValue) {
        if (!b.Exists()) return;
        this.BacklogDocumentsCounter = b.Long("DocumentsCounter");
        this.BacklogDocumentFirstNumber = b.Long("DocumentFirstNumber");
        this.BacklogDocumentFirstDateTime = b.Date("DocumentFirstDateTime");
    }
    protected ReadKktInfo(r: JsonValue) {
        this.ServerVersion = r.Str("ServerVersion");
        if (r.Get("Status").Exists()) this.ReadStatus(r.Get("Status"));
        this.ReadDevice(r.Get("Device"));

        const fn = r.Get("Fn");
        this.FnSerialNumber = fn.Str("SerialNumber");
        this.RnNumber = fn.Str("RnNumber");
        this.FnFnsUrl = fn.Str("FnsUrl");
        const validityDate = fn.Date("ValidityDate");
        if (+validityDate !== +minDate())
            this.FnValidityDate = day(validityDate);
        this.OrganizationInfo = fn.Str("OrganizationName");
        this.FnVatin = fn.Str("Vatin");
        this.FnOfdName = fn.Get("Ofd").Str("Name");
        this.FnOfdVatin = fn.Get("Ofd").Str("Vatin");
        this.FnSaleAddress = fn.Str("SaleAddress");
        this.FnSaleLocation = fn.Str("SaleLocation");

        const driver = r.Get("Driver");
        this.DriverType = driver.Str("Type");
        this.DriverVersion = driver.Str("Version");
        this.DriverVendor = driver.Str("Vendor");
    }
    protected ReadOutputParameters(o: JsonValue) {
        if (!o.Exists()) return;
        this.ShiftState = o.Enum<E.ShiftState>("ShiftState") ?? this.ShiftState;
        this.ShiftNumber = o.IntOr("ShiftNumber", this.ShiftNumber);
        this.CheckNumber = o.IntOr("CheckNumber", this.CheckNumber);
        this.LastCheckNumber = o.IntOr("CheckNumber", this.LastCheckNumber);
        this.NumberOfChecks = o.IntOr("NumberOfChecks", this.NumberOfChecks);
        this.NumberOfDocuments = o.IntOr(
            "NumberOfDocuments",
            this.NumberOfDocuments,
        );
        this.DocumentsCounter = o.Int("DocumentsCounter");
        this.DateTime = o.DateOrNull("DateTime");
        this.ShiftClosingCheckNumber = o.IntOr(
            "ShiftClosingCheckNumber",
            this.ShiftClosingCheckNumber,
        );
        this.ResourcesFn = o.IntOr("ResourcesFn", this.ResourcesFn);
        this.FnValidityDate = o.StrOr("FnValidityDate", this.FnValidityDate);
        this.CashBalance = o.Dec("CashBalance");
        this.ReadBacklog(o.Get("Backlog"));
        if (o.Get("FnWarnings").Exists())
            this.ReadWarnings(o.Get("FnWarnings"));
        else this.ReadWarnings(o.Get("Warnings"));
    }
    protected ReadHeader(h: JsonValue) {
        this.OrganizationInfo = h.Str("OrganizationInfo");
        this.FnVatin = h.Str("Vatin");
        this.RnNumber = h.Str("RnNumber");
        this.FnFnsUrl = h.Str("FnsUrl");
        this.FnOfdName = h.Str("OfdOrganizationName");
        this.FnOfdVatin = h.Str("OfdVatin");
    }
    protected ReadShiftTotal(t: JsonValue) {
        this.Counter = this.ReadCounters(t.Get("Counters"));
        this.ReadShiftIncomeOutcome(t);
    }
    protected ReadShiftIncomeOutcome(t: JsonValue) {
        this.ShiftIncomeSum = t.Get("ShiftIncome").Dec("Sum");
        this.ShiftIncomeCount = t.Get("ShiftIncome").Int("Count");
        this.ShiftOutcomeSum = t.Get("ShiftOutcome").Dec("Sum");
        this.ShiftOutcomeCount = t.Get("ShiftOutcome").Int("Count");
    }
    protected ReadCounters(c: JsonValue) {
        const rows = new Array<M.Counter>();
        this.AddCounter(
            rows,
            "Приход",
            c.Get("Sales"),
            c.Get("SalesCorrection"),
        );
        this.AddCounter(
            rows,
            "Возврат прихода",
            c.Get("SalesReturn"),
            c.Get("SalesReturnCorrection"),
        );
        this.AddCounter(
            rows,
            "Расход",
            c.Get("Purchases"),
            c.Get("PurchasesCorrection"),
        );
        this.AddCounter(
            rows,
            "Возврат расхода",
            c.Get("PurchasesReturn"),
            c.Get("PurchasesReturnCorrection"),
        );
        return rows;
    }
    protected AddCounter(
        rows: M.Counter[],
        operation: string,
        data: JsonValue,
        correction: JsonValue,
    ) {
        if (!data.Exists() && !correction.Exists()) return;

        // Скидка и надбавка коррекции затирают скидку и надбавку операции.
        let discount = data.Get("Discount");
        if (correction.Get("Discount").Exists())
            discount = correction.Get("Discount");
        let adding = data.Get("Adding");
        if (correction.Get("Adding").Exists())
            adding = correction.Get("Adding");

        const payments = data.Get("Payments");
        rows.push(
            Object.assign(new M.Counter(), {
                Operation: operation,
                Count: data.Int("Count"),
                Sum: data.Dec("Sum"),
                SalesCorrectionCount: correction.Int("Count"),
                SalesCorrectionSum: correction.Dec("Sum"),
                Cash: payments.Dec("Cash"),
                Electronically: payments.Dec("Electronically"),
                Prepaid: payments.Dec("Prepaid"),
                Credit: payments.Dec("Credit"),
                Barter: payments.Dec("Barter"),
                DiscountSum: discount.Dec("Sum"),
                DiscountCount: discount.Int("Count"),
                AddingSum: adding.Dec("Sum"),
                AddingCount: adding.Int("Count"),
            }),
        );
    }
    protected ReadDocument(d: JsonValue) {
        this.ServerTime = d.Date("Date");
        this.FiscalDatetime = d.Date("FiscalDate");
        this.ReadOutputParameters(d.Get("OutputParameters"));

        this.DocId = d.Str("DocId");
        this.FiscalSign = d.Str("FiscalSign");
        this.FnSerialNumber = d.Str("Fn");
        this.TaskType = d.Enum<E.CheckType>("TaskType");
        this.PoolId = d.Str("PoolId");
        this.ResultCode = d.Int("ResultCode");
        this.ResultDescription = d.Str("ResultDescription");
        this.IsProcessed = d.Bool("IsProcessed");
        this.FnFFDVersion = d.Str("FfdVersion");
        this.DrawerNumber = d.Int("DrawerNumber");
        this.ServerVersion = d.Str("ServerVersion");
        this.FnSaleAddress = d.Str("SaleAddress");
        this.FnSaleLocation = d.Str("SaleLocation");
        this.ReadHeader(d.Get("DocumentHeader"));
        this.ReadDevice(d.Get("DeviceInfo"));
        this.ReadShiftTotal(d.Get("ShiftTotal"));

        // Данные коррекции — в те же свойства, что задаются для печати чека коррекции.
        const correction = d.Get("CorrectionData");
        if (correction.Exists()) {
            this.CorrectionDataType =
                correction.Enum<E.CorrectionTypes>("Type");
            this.CorrectionDataDescription = correction.Str("Description");
            this.CorrectionDataDate = correction.DateOrNull("Date");
            this.CorrectionDataNumber = correction.Str("Number");
        }

        // Номера и наличные уже могли прийти из выходных параметров отчёта — не затираем нулями.
        this.ShiftNumber = d.IntOr("ShiftNumber", this.ShiftNumber);
        this.CheckNumber = d.IntOr("DocNumber", this.CheckNumber);
        this.CheckNumberInShift = d.IntOr(
            "DocNumberInShift",
            this.CheckNumberInShift,
        );
        if (d.Get("CashSum").Exists()) this.CashBalance = d.Dec("CashSum");

        // Тело чека и коррекции: оплаты, налоги, кассир, СНО — как их прислал сервер.
        if (d.Get("DeviceName").Exists()) this.DeviceName = d.Str("DeviceName");
        if (d.Get("TerminalId").Exists()) this.TerminalId = d.Str("TerminalId");
        if (d.Get("CashierName").Exists())
            this.CashierName = d.Str("CashierName");
        else if (d.Get("DocumentHeader").Get("Cashier").Exists())
            this.CashierName = d.Get("DocumentHeader").Str("Cashier");
        if (d.Get("CashierVatin").Exists())
            this.CashierVatin = d.Str("CashierVatin");
        if (d.Get("Electronically").Exists())
            this.IsElectronically = d.Bool("Electronically");
        this.TaxVariant =
            d.Enum<E.TaxSystem>("TaxType") ??
            d.Enum<E.TaxSystem>("TaxVariant") ??
            this.TaxVariant;

        const payments = d.Get("Payments");
        if (payments.Exists()) {
            this.Cash = this.Pay(payments, "Cash", "Cash");
            this.ElectronicPayment = this.Pay(
                payments,
                "Electronic",
                "ElectronicPayment",
            );
            this.AdvancePayment = this.Pay(
                payments,
                "PrePaid",
                "AdvancePayment",
            );
            this.Credit = this.Pay(payments, "Credit", "Credit");
            this.CashProvision = this.Pay(payments, "Barter", "CashProvision");
        }

        this.SumTaxNone = this.TaxSum(d, "TaxSumNone", this.SumTaxNone);
        this.SumTax0 = this.TaxSum(d, "TaxSum0", this.SumTax0);
        this.SumTax5 = this.TaxSum(d, "TaxSum5", this.SumTax5);
        this.SumTax7 = this.TaxSum(d, "TaxSum7", this.SumTax7);
        this.SumTax10 = this.TaxSum(d, "TaxSum10", this.SumTax10);
        this.SumTax18 = this.TaxSum(d, "TaxSum18", this.SumTax18);
        this.SumTax20 = this.TaxSum(d, "TaxSum20", this.SumTax20);
        this.SumTax22 = this.TaxSum(d, "TaxSum22", this.SumTax22);
        this.SumTax105 = this.TaxSum(d, "TaxSum105", this.SumTax105);
        this.SumTax107 = this.TaxSum(d, "TaxSum107", this.SumTax107);
        this.SumTax110 = this.TaxSum(d, "TaxSum110", this.SumTax110);
        this.SumTax118 = this.TaxSum(d, "TaxSum118", this.SumTax118);
        this.SumTax120 = this.TaxSum(d, "TaxSum120", this.SumTax120);
        this.SumTax122 = this.TaxSum(d, "TaxSum122", this.SumTax122);
    }
    protected ReadCashDocument(d: JsonValue) {
        this.ReadDocument(d);
        this.CashAmount = d.Dec("Sum");
    }
    protected ReadOperationResult(r: JsonValue) {
        this.DocId = r.Str("docId");
        this.ShiftNumber = r.Int("shiftNumber");
        this.FnSerialNumber = r.Str("fnNumber");
        this.RnNumber = r.Str("rnNumber");
        this.FnFnsUrl = r.Str("fnsUrl");
        this.ServerTime = r.Date("datetime");
        this.FiscalDatetime = r.Date("fiscalDatetime");
    }
    protected ReadFiscalResult(r: JsonValue) {
        this.ReadOperationResult(r);
        this.FiscalSign = r.Str("fiscalSign");
        this.CheckNumber = r.Int("fiscalNumber");
    }
    protected ReadOpenShift(r: JsonValue) {
        this.ReadOperationResult(r);
        this.ReadDevice(r.Get("deviceInfo"));
    }
    protected ReadReport(r: JsonValue) {
        this.ReadOperationResult(r);
        this.ReadOutputParameters(r.Get("outputParameters"));
    }
    protected ReadCloseShift(r: JsonValue) {
        this.ReadOperationResult(r);
        this.Counter = this.ReadCounters(
            r.Get("overallTotals").Get("Counters"),
        );
        this.ReadShiftIncomeOutcome(r.Get("shiftTotal"));
        this.ReadDevice(r.Get("deviceInfo"));
    }
    protected ReadQueueTask(r: JsonValue) {
        this.DocId = r.StrOr("DocId", this.DocId);
        this.NumberInQueue = r.Int("NumberInQueue");
        this.ResultCode = r.Int("ResultCode");
        this.ResultDescription = r.Str("ResultDescription");
        this.FiscalSign = r.StrOr("FiscalSign", this.FiscalSign);
        const date = r.Date("Date");
        this.ReportValues = [
            this.QueueRow("DocId", r.Str("DocId"), "Идентификатор документа"),
            this.QueueRow(
                "DocState",
                r.Get("DocState").Text(),
                "Код состояния документа",
            ),
            this.QueueRow(
                "QueueState",
                r.Get("QueueState").Text(),
                "Код состояния очереди",
            ),
            this.QueueRow(
                "NumberInQueue",
                r.Get("NumberInQueue").Text(),
                "Позиция задания в очереди на момент запроса",
            ),
            this.QueueRow(
                "ResultCode",
                r.Get("ResultCode").Text(),
                "Код результата",
            ),
            this.QueueRow(
                "ResultDescription",
                r.Str("ResultDescription"),
                "Описание результата",
            ),
            this.QueueRow(
                "Date",
                +date === +minDate()
                    ? r.Str("Date")
                    : day(date).split("-").reverse().join(".") +
                          " " +
                          date.toTimeString().slice(0, 8),
                "Дата и время последнего изменения статуса задачи",
            ),
            this.QueueRow(
                "FiscalSign",
                r.Str("FiscalSign"),
                "Фискальный признак документа",
            ),
            this.QueueRow(
                "PrintStatusDescription",
                r.Str("PrintStatusDescription"),
                "Описание текущего этапа обработки задания",
            ),
        ];
    }
    protected ReadRequestKm(r: JsonValue) {
        this.IsmConnected = r.Bool("ISMConnected");
        this.FormatChecking = r.Bool("FormatChecking");
        this.Checking = r.Bool("Checking");
        this.CheckingResult = r.Bool("CheckingResult");
        if (r.Get("Code").Exists()) this.ErrorCode = r.Int("Code");
        if (r.Get("Description").Exists())
            this.ErrorDescription = r.Str("Description");
    }
    protected ReadProcessingKm(r: JsonValue) {
        this.Guid = r.StrOr("Guid", this.Guid);
        this.KmResult = r.Bool("Result");
        this.ResultCode = r.Int("ResultCode");
        this.StatusInfo = this.OptionalInt(r, "StatusInfo");
        this.HandleCode = r.Int("HandleCode");
        this.RequestStatus = r.Int("RequestStatus");
        if (r.Get("CodeMarkInfo").isObject)
            this.CodeMarkInfo = this.ReadCodeMark(r.Get("CodeMarkInfo"));
    }
    protected ReadMarkingVerify(r: JsonValue) {
        this.MarkingAnswerCode = r.Int("code");
        this.MarkingDescription = r.Str("description");
        this.ReqId = r.Str("reqId");
        this.ReqTimestamp = r.Long("reqTimestamp");
        this.MarkingModuleStatus = r.Enum<E.LocalModuleStatus>("status");
        this.RequiresDownload = r.Bool("requiresDownload");
        this.MarkingLastUpdate = r.Long("lastUpdate");
        this.MarkingLastSync = r.Long("lastSync");
        this.IsCheckedOffline = r.Bool("isCheckedOffline");
        this.MarkingModuleVersion = r.Str("version");
        this.MarkingModuleId = r.Str("inst");
        this.MarkingServiceUrl = r.Str("serviceUrl");
        this.MarkingCodes = r
            .Get("codes")
            .Items()
            .filter((v) => v.isObject)
            .map((v) => this.ReadCodeMark(v));
    }
    protected ReadCodeMark(e: JsonValue): M.CodeMarkInfo {
        return Object.assign(new M.CodeMarkInfo(), {
            Cis: e.Str("cis"),
            DataMatrix: e.Str("dataMatrix"),
            Valid: e.Bool("valid"),
            PrintView: e.Str("printView"),
            GroupIds: e
                .Get("groupIds")
                .Items()
                .map((v) => enumInteger(v.Text()) ?? 0),
            Verified: e.Bool("verified"),
            Realizable: e.Bool("realizable"),
            Utilised: e.Bool("utilised"),
            Found: e.Bool("found"),
            ExpireDate: e.Str("expireDate"),
            VariableExpirations: this.Raw(e, "variableExpirations"),
            ProductionDate: e.Str("productionDate"),
            ProductWeight: this.OptionalInt(e, "productWeight"),
            PrVetDocument: e.Str("prVetDocument"),
            IsOwner: this.OptionalBool(e, "isOwner"),
            ErrorCode: this.OptionalInt(e, "errorCode"),
            ServiceCode: e.Str("code"),
            Message: e.Str("message"),
            IsTracking: e.Bool("isTracking"),
            Sold: e.Bool("sold"),
            Gtin: e.Str("gtin"),
            PackageType: e.Str("packageType"),
            Parent: e.Str("parent"),
            ProducerInn: e.Str("producerInn"),
            Mrp: this.OptionalInt(e, "mrp"),
            GrayZone: e.Bool("grayZone"),
            Smp: this.OptionalInt(e, "smp"),
            IsBlocked: e.Bool("isBlocked"),
            IsGreyGtin: e.Bool("isGreyGtin"),
            Ogvs: e
                .Get("ogvs")
                .Items()
                .map((item) => item.Text()),
            InnerUnitCount: this.OptionalInt(e, "innerUnitCount"),
            SoldUnitCount: this.OptionalInt(e, "soldUnitCount"),
            ProductionSerialNumber: e.Str("productionSerialNumber"),
            ProductionBatchNumber: e.Str("productionBatchNumber"),
            FactorySerialNumber: e.Str("factorySerialNumber"),
            PackageQuantity: this.OptionalInt(e, "packageQuantity"),
            EliminationState: this.OptionalInt(e, "eliminationState"),
        });
    }
}
