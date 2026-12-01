import type { DecimalValue } from "./decimal.js";
import * as E from "./enums.js";
import { minDate } from "./json.js";

export class Position {
    FiscalString: boolean = false;
    Name: string = "";
    Quantity: DecimalValue = 1;
    PriceWithDiscount: DecimalValue = 0;
    SumWithDiscount: DecimalValue = 0;
    Tax: E.TaxRate = 0 as E.TaxRate;
    SignCalculationObject: E.SignCalculationObject | null = null;
    SignMethodCalculation: E.SignMethodCalculation | null = null;
    MeasureOfQuantity: E.MeasureOfQuantity | null = null;
    MeasurementUnit: string | null = null;
    AdditionalAttribute: string | null = null;
    Cis: string | null = null;
    Cis_Base64: string | null = null;
    CommodityGroup: string | null = null;
    CountryOfOrigin: string | null = null;
    CustomsDeclaration: string | null = null;
    Department: number = 0;
    DiscountSum: DecimalValue = 0;
    ExciseAmount: DecimalValue | null = null;
    FractionalQuantityDenominator: number = 0;
    FractionalQuantityNumerator: number = 0;
    GTIN: string | null = null;
    SerialNumber: string | null = null;
    StampType: string | null = null;
    IndustryAttributeAttributeValue: string | null = null;
    IndustryAttributeDocumentDate: string | null = null;
    IndustryAttributeDocumentNumber: string | null = null;
    IndustryAttributeIdentifierFoiv: string | null = null;
    SignSubjectCalculationAgent: E.AgentType | null = null;
    PayingAgentOperation: string | null = null;
    PayingAgentPhone: string[] | null = null;
    ReceivePaymentsOperatorPhone: string[] | null = null;
    MoneyTransferOperatorAddress: string | null = null;
    MoneyTransferOperatorName: string | null = null;
    MoneyTransferOperatorPhone: string[] | null = null;
    MoneyTransferOperatorVATIN: string | null = null;
    VendorDataName: string | null = null;
    VendorDataPhones: string[] | null = null;
    VendorDataVatin: string | null = null;
    TaxSum: DecimalValue = 0;
    Text: string | null = null;
    Font: E.PrintFont | null = null;
    Alignment: E.PrintAlignment | null = null;
    TextFont: E.PrintFont | null = null;
    TextAlignment: E.PrintAlignment | null = null;
    lineStyle: E.LineStyle | null = null;
    BarcodeType: E.BarcodeType = E.BarcodeType.QR;
    BarcodeValue: string | null = null;
    BarcodeAlignment: E.PrintAlignment = E.PrintAlignment.Center;
    PictureValue: string | null = null;
    PictureAlignment: E.PictureAlignment = E.PictureAlignment.Center;
}

export class Counter {
    Operation: string = "";
    Count: number = 0;
    Sum: DecimalValue = 0;
    SalesCorrectionCount: number = 0;
    SalesCorrectionSum: DecimalValue = 0;
    Cash: DecimalValue = 0;
    Electronically: DecimalValue = 0;
    Prepaid: DecimalValue = 0;
    Credit: DecimalValue = 0;
    Barter: DecimalValue = 0;
    DiscountSum: DecimalValue = 0;
    DiscountCount: number = 0;
    AddingSum: DecimalValue = 0;
    AddingCount: number = 0;
}

export class DeviceListResponse {
    DeviceName: string | null = null;
    Driver: E.DeviceType = 0 as E.DeviceType;
    Pool: string | null = null;
    DeviceStatusDescription: string | null = null;
}

export class ReportValue {
    Key: string = "";
    Value: string = "";
    Description: string = "";
}

export class KktLicense {
    Number: number = 0;
    Name: string | null = null;
    ValidFrom: Date = minDate();
    ValidUntil: Date = minDate();
    UnitVersion: string | null = null;
    Description: string | null = null;
    IsActive: boolean = false;
}

export class CodeMarkInfo {
    Cis: string = "";
    DataMatrix: string = "";
    Valid: boolean = false;
    PrintView: string = "";
    GroupIds: number[] = [];
    Verified: boolean = false;
    Realizable: boolean = false;
    Utilised: boolean = false;
    Found: boolean = false;
    ExpireDate: string = "";
    VariableExpirations: string = "";
    ProductionDate: string = "";
    ProductWeight: number | null = null;
    PrVetDocument: string = "";
    IsOwner: boolean | null = null;
    ErrorCode: number | null = null;
    ServiceCode: string = "";
    Message: string = "";
    IsTracking: boolean = false;
    Sold: boolean = false;
    Gtin: string = "";
    PackageType: string = "";
    Parent: string = "";
    ProducerInn: string = "";
    Mrp: number | null = null;
    GrayZone: boolean = false;
    Smp: number | null = null;
    IsBlocked: boolean = false;
    IsGreyGtin: boolean = false;
    Ogvs: string[] = [];
    InnerUnitCount: number | null = null;
    SoldUnitCount: number | null = null;
    ProductionSerialNumber: string = "";
    ProductionBatchNumber: string = "";
    FactorySerialNumber: string = "";
    PackageQuantity: number | null = null;
    EliminationState: number | null = null;
}

export class PositionTable extends Array<Position> {
    Add(row = new Position()): Position {
        this.push(row);
        return row;
    }
    Clear(): void {
        this.length = 0;
    }
}
