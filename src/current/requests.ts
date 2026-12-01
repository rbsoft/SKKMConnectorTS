import * as E from "./enums.js";
import { wireDate } from "./dateTime.js";
import { Position } from "./models.js";
import { ConnectorState } from "./state.js";

function nonBlank(value: string | null) {
    return value?.trim() ? value : null;
}
function nonEmptyArray(value: string[] | null) {
    return value?.length ? value : null;
}
function group(fields: Record<string, unknown>) {
    return Object.values(fields).some(
        (v) => v != null && v !== "" && !(Array.isArray(v) && !v.length),
    )
        ? fields
        : null;
}
const taxRates = [
    "none",
    "0",
    "5",
    "7",
    "10",
    "18",
    "20",
    "22",
    "5/105",
    "7/107",
    "10/110",
    "18/118",
    "20/120",
    "22/122",
];
function fiscalString(row: Position) {
    return {
        Name: row.Name,
        Quantity: row.Quantity,
        PriceWithDiscount: row.PriceWithDiscount,
        SumWithDiscount: row.SumWithDiscount,
        DiscountSum: row.DiscountSum,
        Tax: taxRates[row.Tax] ?? "none",
        TaxSum: row.TaxSum,
        Department: row.Department,
        SignMethodCalculation: row.SignMethodCalculation,
        SignCalculationObject: row.SignCalculationObject,
        MeasureOfQuantity: row.MeasureOfQuantity ?? E.MeasureOfQuantity.Piece,
        MeasurementUnit: !row.MeasurementUnit ? "шт" : row.MeasurementUnit,
        ExciseAmount: row.ExciseAmount,
        CountryOfOrigin: row.CountryOfOrigin,
        CustomsDeclaration: row.CustomsDeclaration,
        SignSubjectCalculationAgent: row.SignSubjectCalculationAgent,
        AgentData: !row.PayingAgentOperation
            ? null
            : {
                  PayingAgentOperation: row.PayingAgentOperation,
                  PayingAgentPhone: nonEmptyArray(row.PayingAgentPhone),
                  ReceivePaymentsOperatorPhone: nonEmptyArray(
                      row.ReceivePaymentsOperatorPhone,
                  ),
                  MoneyTransferOperatorPhone: nonEmptyArray(
                      row.MoneyTransferOperatorPhone,
                  ),
                  MoneyTransferOperatorName: nonBlank(
                      row.MoneyTransferOperatorName,
                  ),
                  MoneyTransferOperatorAddress: nonBlank(
                      row.MoneyTransferOperatorAddress,
                  ),
                  MoneyTransferOperatorVatin: nonBlank(
                      row.MoneyTransferOperatorVATIN,
                  ),
              },
        Vendor: !row.VendorDataName
            ? null
            : {
                  Name: row.VendorDataName,
                  Phones: row.VendorDataPhones,
                  Vatin: row.VendorDataVatin,
              },
        FractionalQuantity:
            row.FractionalQuantityNumerator > 0 &&
            row.FractionalQuantityDenominator > 0
                ? {
                      Numerator: row.FractionalQuantityNumerator,
                      Denominator: row.FractionalQuantityDenominator,
                  }
                : null,
        GoodCodeData: group({
            GTIN: nonBlank(row.GTIN),
            SerialNumber: nonBlank(row.SerialNumber),
            CommodityGroup: nonBlank(row.CommodityGroup),
            Barcode: nonBlank(row.Cis),
            MarkingCode: nonBlank(row.Cis_Base64),
            StampType: nonBlank(row.StampType),
        }),
        IndustryAttribute: !row.IndustryAttributeIdentifierFoiv
            ? null
            : {
                  IdentifierFoiv: row.IndustryAttributeIdentifierFoiv,
                  DocumentDate: nonBlank(row.IndustryAttributeDocumentDate),
                  DocumentNumber: nonBlank(row.IndustryAttributeDocumentNumber),
                  AttributeValue: nonBlank(row.IndustryAttributeAttributeValue),
              },
        AdditionalAttribute: nonBlank(row.AdditionalAttribute),
    };
}

function barcode(
    type: E.BarcodeType,
    value: string,
    alignment: E.PrintAlignment | null,
) {
    const base64 =
        /[a-z]/i.test(value) &&
        /^(?:[a-z0-9+/]{4})*(?:[a-z0-9+/]{2}==|[a-z0-9+/]{3}=)?$/i.test(
            value.replace(/[ \t\r\n]/g, ""),
        );
    return {
        Barcode: {
            Type: E.BarcodeType[type],
            [base64 ? "ValueBase64" : "Value"]: value,
            Alignment:
                alignment == null
                    ? null
                    : E.PrintAlignment[alignment]?.toLowerCase(),
        },
    };
}
function enumTag<T extends number>(
    members: Record<string, string | T>,
    tag: string,
): T | undefined {
    const name = Object.keys(members).find(
        (key) => key.toLowerCase() === tag && typeof members[key] === "number",
    );
    return name === undefined ? undefined : (members[name] as T);
}
function textLine(
    line: string,
    font: E.PrintFont | null,
    alignment: E.PrintAlignment | null,
) {
    const match = /^\[([^\]]*)\]/.exec(line);
    let style: E.LineStyle | undefined, code: E.BarcodeType | undefined;
    const tags =
        match?.[1]
            ?.toLowerCase()
            .split(",")
            .map((t) => t.trim()) ?? [];
    const separator = tags.includes("line");
    let recognized = separator;
    for (const tag of tags) {
        const lineStyle = enumTag(E.LineStyle, tag),
            barcodeType = enumTag(E.BarcodeType, tag);
        const align = enumTag(E.PrintAlignment, tag),
            printFont = enumTag(E.PrintFont, tag);
        if (
            lineStyle !== undefined &&
            (lineStyle !== E.LineStyle.Bold || separator)
        )
            style = lineStyle;
        else if (barcodeType !== undefined) code = barcodeType;
        else if (align !== undefined) alignment = align;
        else if (printFont !== undefined) font = printFont;
        else continue;
        recognized = true;
    }
    if (recognized && match) line = line.slice(match[0].length);
    if (separator || (style !== undefined && !line))
        return { SeparatorLine: { lineStyle: style ?? E.LineStyle.Solid } };
    if (code !== undefined) return barcode(code, line.trim(), alignment);
    return {
        TextString: {
            Text: line,
            Font: font == null ? null : E.PrintFont[font],
            Alignment:
                alignment == null
                    ? null
                    : E.PrintAlignment[alignment]?.toLowerCase(),
        },
    };
}
function lineJson(row: Position): object {
    if (row.FiscalString) return { FiscalString: fiscalString(row) };
    if (row.PictureValue)
        return {
            Picture: {
                Value: row.PictureValue,
                Alignment: row.PictureAlignment,
            },
        };
    if (row.BarcodeValue)
        return barcode(row.BarcodeType, row.BarcodeValue, row.BarcodeAlignment);
    if (row.lineStyle != null)
        return { SeparatorLine: { lineStyle: row.lineStyle } };
    return textLine(row.Text ?? "", row.Font, row.Alignment);
}
function positionLines(row: Position) {
    const lines = [lineJson(row)];
    if (row.FiscalString && row.Text)
        lines.push(textLine(row.Text, row.TextFont, row.TextAlignment));
    return lines;
}
export class RequestBuilder extends ConnectorState {
    protected SlipBody() {
        const lines: object[] = this.Text
            ? this.Text.replace(/\r\n/g, "\n")
                  .split("\n")
                  .map((line) => textLine(line, null, null))
            : [];
        return {
            DeviceName: this.DeviceName,
            Positions: lines.concat(
                this.Positions.filter((p) => !p.FiscalString).map(lineJson),
            ),
        };
    }
    private ElectronicPaymentInfo() {
        return this.electronicPayments.length
            ? this.electronicPayments.map((p) => ({
                  ...p,
                  Identifiers: nonBlank(p.Identifiers),
                  AdditionalInformation: nonBlank(p.AdditionalInformation),
              }))
            : null;
    }
    protected CheckBase() {
        return {
            DeviceName: this.DeviceName,
            Cashier: {
                Name: this.CashierName.trim(),
                Vatin: this.CashierVatin.trim(),
            },
        };
    }
    protected CheckBody() {
        return {
            ...this.CheckBase(),
            PaymentType: this.PaymentType,
            TaxVariant: this.TaxVariant,
            CorrectionData: this.CorrectionJson(),
            Customer: this.CustomerJson(),
            SaleLocation: this.SaleLocation,
            SaleAddress: this.SaleAddress,
            SenderEmail: this.SenderEmail,
            OperationOnline: this.IsOperationOnline,
            IndustryAttribute: group({
                IdentifierFoiv: this.IndustryAttributeIdentifierFoiv,
                DocumentDate: this.IndustryAttributeDocumentDate,
                DocumentNumber: this.IndustryAttributeDocumentNumber,
                AttributeValue: nonBlank(this.IndustryAttributeAttributeValue),
            }),
            UserAttribute: group({
                Name: this.UserAttributeName,
                Value: this.UserAttributeValue,
            }),
            OperationalAttribute: group({
                DateTime: this.OperationalAttributeDateTime,
                OperationId: this.OperationalAttributeOperationID,
                OperationData: this.OperationalAttributeOperationData,
            }),
            ElectronicPaymentInfo: this.ElectronicPaymentInfo(),
            Electronically: this.IsElectronically,
            TimeZone: this.TimeZone,
            TextBefore: this.TextBefore,
            TextAfter: this.TextAfter,
            AdditionalAttribute: nonBlank(this.AdditionalAttribute),
            AgentSign: this.AgentSign,
            AgentData: group({
                PayingAgentOperation: this.PayingAgentOperation,
                PayingAgentPhone: nonEmptyArray(this.PayingAgentPhone),
                ReceivePaymentsOperatorPhone: nonEmptyArray(
                    this.ReceivePaymentsOperatorPhone,
                ),
                MoneyTransferOperatorPhone: nonEmptyArray(
                    this.MoneyTransferOperatorPhone,
                ),
                MoneyTransferOperatorName: this.MoneyTransferOperatorName,
                MoneyTransferOperatorAddress: nonBlank(
                    this.MoneyTransferOperatorAddress,
                ),
                MoneyTransferOperatorVatin: this.MoneyTransferOperatorVatin,
            }),
            Vendor: group({
                Name: this.VendorDataName,
                Phones: this.VendorDataPhones,
                Vatin: this.VendorDataVatin,
            }),
            Payments: this.PaymentsJson(),
            Positions: this.Positions.flatMap(positionLines),
        };
    }
    protected Correction105Body() {
        return {
            ...this.CheckBase(),
            DocId: this.docIdFromResponse ? null : this.DocId || null,
            PaymentType: this.PaymentType,
            TaxVariant: this.TaxVariant,
            Customer: this.CustomerJson(),
            AdditionalAttribute: nonBlank(this.AdditionalAttribute),
            CorrectionData: this.CorrectionJson(),
            Payments: this.PaymentsJson(),
            SumTaxNone: this.SumTaxNone,
            SumTax0: this.SumTax0,
            SumTax5: this.SumTax5,
            SumTax7: this.SumTax7,
            SumTax10: this.SumTax10,
            SumTax18: this.SumTax18,
            SumTax20: this.SumTax20,
            SumTax22: this.SumTax22,
            SumTax105: this.SumTax105,
            SumTax107: this.SumTax107,
            SumTax110: this.SumTax110,
            SumTax118: this.SumTax118,
            SumTax120: this.SumTax120,
            SumTax122: this.SumTax122,
        };
    }
    protected CashBody() {
        return {
            ...this.CheckBase(),
            Sum: this.CashAmount,
        };
    }
    protected CustomerJson() {
        return group({
            Info: this.CustomerInfo,
            Vatin: this.CustomerVatin,
            Email: this.CustomerEmail,
            Phone: this.CustomerPhone,
            DateOfBirth: this.CustomerDateOfBirth,
            Citizenship: this.CustomerCitizenship,
            DocumentTypeCode: this.CustomerDocumentTypeCode,
            DocumentData: this.CustomerDocumentData,
            Address: this.CustomerAddress,
        });
    }
    protected CorrectionJson() {
        return group({
            Type: this.CorrectionDataType,
            Description: this.CorrectionDataDescription,
            Date:
                this.CorrectionDataDate == null
                    ? null
                    : wireDate(this.CorrectionDataDate),
            Number: this.CorrectionDataNumber,
        });
    }
    protected PaymentsJson() {
        return {
            Cash: this.Cash,
            ElectronicPayment: this.ElectronicPayment,
            AdvancePayment: this.AdvancePayment,
            Credit: this.Credit,
            CashProvision: this.CashProvision,
        };
    }
    protected RequestKmBody() {
        return {
            DeviceName: this.DeviceName,
            RequestKM: {
                Guid: this.Guid,
                NotSendToServer: this.NotSendToServer,
                WaitForResult: this.WaitForResult,
                MarkingCode: this.MarkingCode,
                PlannedStatus: this.PlannedStatus,
                Quantity: this.Quantity,
                MeasureOfQuantity: this.MeasureOfQuantity,
                FractionalQuantityNumerator: this.FractionalQuantityNumerator,
                FractionalQuantityDenominator:
                    this.FractionalQuantityDenominator,
            },
        };
    }
}
