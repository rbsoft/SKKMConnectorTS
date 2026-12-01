import test from "node:test";
import assert from "node:assert/strict";
import { createServer } from "node:http";
import {
    SkkmConnector,
    CheckType,
    TaxSystem,
    SignCalculationObject,
    SignMethodCalculation,
    TaxRate,
    Decimal,
    DeviceListResponse,
    Counter,
    KktLicense,
    ReportValue,
    CodeMarkInfo,
} from "RBSoftSkkm";
import { SkkmConnector as Legacy } from "RBSoftSkkm/legacy";

async function fixture(t, handler) {
    const server = createServer(async (req, res) => {
        let body = "";
        for await (const chunk of req) body += chunk;
        handler(req, res, body ? JSON.parse(body) : null, body);
    });
    await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
    t.after(() => {
        server.closeAllConnections();
        return new Promise((resolve) => server.close(resolve));
    });
    const client = new SkkmConnector();
    client.Address = "127.0.0.1:" + server.address().port;
    return client;
}

test("позиции, оплаты и повторный чек коррекции", async (t) => {
    const requests = [];
    const c = await fixture(t, (req, res, body) => {
        requests.push({ url: req.url, body });
        res.end(
            JSON.stringify({
                Success: true,
                Result: { DocId: "from-server", FiscalSign: "123" },
            }),
        );
    });
    c.NewCheck(CheckType.Sale, TaxSystem.Osn, " Кассир ");
    const row = c.AddPosition(
        "Чай",
        1,
        100,
        100,
        TaxRate.Vat22_122,
        SignCalculationObject.Goods,
        SignMethodCalculation.FullPayment,
    );
    row.Text = "[bold,center]Комментарий";
    c.AddElectronicPaymentInfo(100);
    c.ElectronicPayment = 100;
    assert.equal(await c.PrintCheck(), true);
    const check = requests[0].body;
    assert.deepEqual(check.Cashier, { Name: "Кассир", Vatin: "" });
    assert.equal(check.Positions[0].FiscalString.Tax, "22/122");
    assert.equal(check.Positions[0].FiscalString.MeasurementUnit, "шт");
    assert.deepEqual(check.Positions[1], {
        TextString: { Text: "Комментарий", Font: "Bold", Alignment: "center" },
    });
    assert.deepEqual(check.ElectronicPaymentInfo, [{ Amount: 100 }]);
    assert.equal(check.AdditionalAttribute, undefined);
    assert.equal(c.DocId, "from-server");
    c.SumTax0 = 0;
    c.CorrectionDataDate = "2026-10-11T15:30:00";
    await c.PrintCheckCorrection105();
    assert.equal(requests[1].body.DocId, undefined);
    assert.equal(requests[1].body.SumTax0, 0);
    assert.equal(requests[1].body.CorrectionData.Date, "2026-10-11T15:30:00");
    c.DocId = "from-server";
    await c.PrintCheckCorrection105();
    assert.equal(requests[2].body.DocId, "from-server");
    c.NewCheck(CheckType.SaleReturn, TaxSystem.Usn);
    assert.equal(c.Positions.length, 0);
    assert.equal(c.CashierName, " Кассир ");
    assert.equal(c.SumTax0, null);
});

test("список чеков, фильтры и очистка результатов", async (t) => {
    const urls = [];
    const c = await fixture(t, (req, res) => {
        urls.push(req.url);
        res.end(
            urls.length === 1
                ? '{"success":true,"result":[{"Sum":12.00,"PaymentType":1,"Fn":9123456789012345678}]}'
                : '{"Success":true,"Result":[]}',
        );
    });
    Object.assign(c, {
        DeviceName: "А &!",
        FromDate: new Date(2026, 1, 6),
        ShiftNumber: 3,
        IsProcessed: false,
    });
    assert.equal(await c.GetCheckList(), true);
    assert.equal(
        urls[0],
        "/PrintService/api/v4/check/list?device=%D0%90%20%26%21&from=2026-02-06&shift=3&isProcessed=false",
    );
    assert.deepEqual(
        c.ReportValues.map((r) => r.Value),
        ["", "12.00", "Sale", "9123456789012345678"],
    );
    assert.equal(c.IsProcessed, null);
    assert.equal(await c.GetDeviceListByPool(), false);
    assert.equal(c.ErrorCode, 400);
    assert.deepEqual(c.ReportValues, []);
});

test("ошибки HTTP, некорректный ответ и закрытие", async (t) => {
    const responses = [
        [200, '{"Success":true,"Result":{"version":"4"}}'],
        [401, "<p>Error &quot;Нет доступа&quot;</p>"],
        [404, '{"description":"Нет кассы"}'],
        [200, "bad"],
        [200, " "],
    ];
    const c = await fixture(t, (req, res) => {
        const [status, body] = responses.shift();
        res.writeHead(status);
        res.end(body);
    });
    assert.equal(await c.Ping(), true);
    assert.equal(c.ServerVersion, "4");
    for (const [code, description] of [
        [401, "Нет доступа"],
        [404, "Нет кассы"],
        [200, "Некорректный ответ сервера."],
        [0, ""],
    ]) {
        assert.equal(await c.Ping(), false);
        assert.equal(c.ErrorCode, code);
        assert.ok(c.ErrorDescription.endsWith(description));
        assert.equal(c.ServerVersion, "");
    }
    c.Dispose();
    assert.equal(await c.Ping(), false);
    assert.equal(c.ErrorCode, -1);
    assert.equal(typeof new Legacy().NewRequest, "function");
});

test("отмена выполняющегося запроса", async (t) => {
    let started;
    const received = new Promise((resolve) => {
        started = resolve;
    });
    const c = await fixture(t, () => started());
    const request = c.Ping();
    await received;
    c.Cancel();
    assert.equal(await request, false);
    assert.equal(c.ErrorCode, -3);
});

test("Decimal и DateTime сохраняют значения при обмене с сервером", async (t) => {
    const requests = [];
    const c = await fixture(t, (req, res, body, raw) => {
        requests.push({ body, raw });
        res.end(
            '{"Success":true,"Result":{"Payments":{"Cash":79228162514264337593543950335},"CorrectionData":{"Date":"2026-11-30T12:34:56.1234567"}}}',
        );
    });
    c.Cash = 0.1 + 0.2;
    c.ElectronicPayment = new Decimal("12345678901234567890.12345678");
    c.CorrectionDataDate = new Date("2026-11-30T12:00:00Z");
    await c.PrintCheckCorrection105();
    assert.equal(requests[0].body.CorrectionData.Date, "2026-11-30T12:00:00Z");
    assert.equal(requests[0].body.Payments.Cash, 0.3);
    assert.match(
        requests[0].raw,
        /"ElectronicPayment":12345678901234567890\.12345678\b/,
    );
    await c.GetCheck();
    assert.equal(c.Cash.toString(), "79228162514264337593543950335");
    assert.equal(c.CorrectionDataDate.toJSON(), "2026-11-30T12:34:56.1234567");
    await c.PrintCheckCorrection105();
    assert.match(requests[2].raw, /"Cash":79228162514264337593543950335\b/);
    assert.equal(
        requests[2].body.CorrectionData.Date,
        "2026-11-30T12:34:56.1234567",
    );
});

test("повторяющиеся ключи, Int64 и некорректные числовые строки", async (t) => {
    const c = await fixture(t, (req, res) =>
        res.end(
            '{"Success":true,"Result":{"DocNumber":4,"DocNumber":5,"DOCNUMBER":7,"ShiftNumber":"0x10","CashSum":"0b11","Backlog":{"DocumentsCounter":9007199254740993,"DocumentFirstNumber":"-9223372036854775808"},"DeviceTime":"2026-11-30T12:34:56.1234567"}}',
        ),
    );
    assert.equal(await c.GetStatus(), true);
    assert.equal(c.CheckNumber, 5);
    assert.equal(c.ShiftNumber, 0);
    assert.equal(c.CashBalance, 0);
    assert.equal(c.BacklogDocumentsCounter, 9007199254740993n);
    assert.equal(c.BacklogDocumentFirstNumber, -9223372036854775808n);
    assert.equal(c.DeviceTime.toJSON(), "2026-11-30T12:34:56.1234567");
});

test("DTO-результаты возвращаются как экземпляры своих классов", async (t) => {
    const c = await fixture(t, (req, res) => {
        const u = req.url ?? "";
        if (u.endsWith("/kkt/list")) {
            res.end(
                JSON.stringify({
                    Success: true,
                    Result: [
                        {
                            DeviceName: "K1",
                            Driver: 3,
                            Pool: "P1",
                            DeviceStatusDescription: "OK",
                        },
                    ],
                }),
            );
        } else if (u.includes("/kkt/list/byPool")) {
            res.end(JSON.stringify({ Success: true, Result: ["K1"] }));
        } else if (u.includes("/kkt/counters/shift")) {
            res.end(
                JSON.stringify({
                    Success: true,
                    Result: { Counters: { Sales: { Count: 1, Sum: 100 } } },
                }),
            );
        } else if (u.includes("/kkt?")) {
            res.end(
                JSON.stringify({
                    Success: true,
                    Result: {
                        Device: {
                            Model: "M1",
                            KktLicenses: [
                                {
                                    Number: 1,
                                    Name: "L1",
                                    ValidFrom: "2026-01-01T00:00:00",
                                    ValidUntil: "2027-01-01T00:00:00",
                                    IsActive: true,
                                },
                            ],
                        },
                    },
                }),
            );
        } else if (u.includes("/marking/km/verify")) {
            res.end(
                JSON.stringify({
                    Success: true,
                    Result: { codes: [{ cis: "abc", valid: true }] },
                }),
            );
        } else if (u.includes("/marking/km/result")) {
            res.end(
                JSON.stringify({
                    Success: true,
                    Result: {
                        Guid: "g1",
                        CodeMarkInfo: { cis: "abc", valid: true },
                    },
                }),
            );
        } else if (u.includes("/check/list")) {
            res.end(JSON.stringify({ Success: true, Result: [{ DocId: "d1" }] }));
        } else if (u.includes("/queue/task")) {
            res.end(
                JSON.stringify({
                    Success: true,
                    Result: { DocId: "d1", Date: "2026-10-29T08:05:09" },
                }),
            );
        } else {
            res.end(JSON.stringify({ Success: true, Result: {} }));
        }
    });

    assert.equal(await c.GetDeviceList(), true);
    assert.ok(c.DeviceList[0] instanceof DeviceListResponse);
    assert.ok(c.ReportValues[0] instanceof ReportValue);

    assert.equal(await c.GetDeviceListByPool(), true);
    assert.ok(c.DeviceList[0] instanceof DeviceListResponse);

    assert.equal(await c.GetTotals(), true);
    assert.ok(c.Counter[0] instanceof Counter);

    assert.equal(await c.GetKktInfo(), true);
    assert.ok(c.KktLicenses[0] instanceof KktLicense);

    c.Codes = "abc";
    assert.equal(await c.VerifyMarking(), true);
    assert.ok(c.MarkingCodes[0] instanceof CodeMarkInfo);

    assert.equal(await c.GetProcessingKMResult(), true);
    assert.ok(c.CodeMarkInfo instanceof CodeMarkInfo);

    assert.equal(await c.GetCheckList(), true);
    assert.ok(c.ReportValues.every((r) => r instanceof ReportValue));

    c.DocId = "d1";
    assert.equal(await c.GetQueueTask(), true);
    assert.ok(c.ReportValues.every((r) => r instanceof ReportValue));
});

test("разбор Address с пробелом перед портом и без хоста", async (t) => {
    let calls = 0;
    const c = await fixture(t, (req, res) => {
        calls++;
        res.end('{"Success":true,"Result":{"version":"4"}}');
    });
    const port = c.Address.split(":")[1];
    c.Address = `127.0.0.1: ${port}`;
    assert.equal(await c.Ping(), true);
    assert.equal(c.ServerVersion, "4");

    c.Address = ` : ${port} `;
    assert.equal(await c.Ping(), true);
    assert.equal(calls, 2);
});

test("корневой экспорт пакета содержит только актуальный API", async () => {
    const root = await import("RBSoftSkkm");
    assert.equal("LegacySkkmConnector" in root, false);
    assert.equal("Cashier" in root, false);
    assert.equal("DeviceSettings" in root, false);
    assert.equal(Object.keys(root).length, 33);
});

test("RequestKM генерирует новый UUID v4 на каждый вызов", async (t) => {
    const guids = [];
    const c = await fixture(t, (req, res, body) => {
        guids.push(body.RequestKM.Guid);
        res.end('{"Success":true,"Result":{"ISMConnected":true}}');
    });
    assert.equal(await c.RequestKM(), true);
    assert.equal(await c.RequestKM(), true);
    assert.equal(guids.length, 2);
    assert.notEqual(guids[0], guids[1]);
    for (const id of guids) {
        assert.match(
            id,
            /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/,
        );
    }
});
