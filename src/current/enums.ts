export { AgentType } from "../dto/enums/AgentType.js";

export { BarcodeType } from "../dto/enums/BarcodeType.js";

export { CheckTimeZone } from "../dto/enums/CheckTimeZone.js";

export { CheckType } from "../dto/enums/CheckType.js";

export enum CorrectionTypes {
    OnOwn = 0,
    AsPrescribed = 1,
}

export enum DeviceClass {
    Printer = 1,
    CheckPrinter = 2,
    Fr = 3,
    Kkt = 4,
    Acquiring = 5,
    Tsd = 6,
    Weigher = 7,
    LabelWeigher = 8,
    BarcodeScanner = 9,
}

export enum DeviceType {
    Shtrih = 1,
    Native1C = 2,
    AtolFRv10 = 3,
    RrElectro = 4,
    Native1C5000 = 5,
    KktLab = 6,
    TorgBalance = 7,
    EmulatorFR = 100,
}

export { ElectronicPaymentMethod } from "../dto/enums/ElectronicPaymentMethod.js";

export { KmConfirmationType } from "../dto/enums/KmConfirmationType.js";

export enum LicenseStatus {
    None = 0,
    Ok = 1,
    Fail = 2,
    Blocked = 3,
}

export { LineStyle } from "../dto/enums/LineStyle.js";

export enum LocalModuleStatus {
    Unknown = 0,
    Ready = 1,
    Initialization = 2,
    Failure = 3,
    NotConfigured = 4,
}

export enum MarkingPlannedStatus {
    NotSpecified = 0,
    Sold = 1,
    InSale = 2,
    Returned = 3,
    PartiallyReturned = 4,
    PieceInSale = 5,
    MeasuredSold = 6,
    Unchanged = 255,
}

export { MeasureOfQuantity } from "../dto/enums/MeasureOfQuantity.js";

export { PictureAlignment } from "../dto/enums/PictureAlignment.js";

export enum PrintAlignment {
    Left = 0,
    Center = 1,
    Right = 2,
    Width = 3,
}

export { PrintFont } from "../dto/enums/PrintFont.js";

export enum QueueTaskStatus {
    New = 0,
    Sent = 1,
    Ok = 2,
    Error = -1,
}

export { ShiftState } from "../dto/enums/ShiftState.js";

export enum SignCalculationObject {
    NotApplicable = 0,
    Goods = 1,
    ExcisableGoods = 2,
    Work = 3,
    Service = 4,
    GamblingStake = 5,
    GamblingPrize = 6,
    LotteryTicket = 7,
    LotteryPrize = 8,
    IntellectualProperty = 9,
    Advance = 10,
    AgentFee = 11,
    Payout = 12,
    Other = 13,
    PropertyRight = 14,
    NonOperatingIncome = 15,
    OtherPayments = 16,
    TradeFee = 17,
    TouristTax = 18,
    Deposit = 19,
    Expense = 20,
    PensionContributionIp = 21,
    PensionContribution = 22,
    MedicalContributionIp = 23,
    MedicalContribution = 24,
    SocialContribution = 25,
    CasinoPayment = 26,
    CashWithdrawalByAgent = 27,
    ExcisableMarkedWithoutCode = 30,
    ExcisableMarkedWithCode = 31,
    MarkedWithoutCode = 32,
    MarkedWithCode = 33,
}

export { SignMethodCalculation } from "../dto/enums/SignMethodCalculation.js";

export enum TaxRate {
    None,
    Vat0,
    Vat5,
    Vat7,
    Vat10,
    Vat18,
    Vat20,
    Vat22,
    Vat5_105,
    Vat7_107,
    Vat10_110,
    Vat18_118,
    Vat20_120,
    Vat22_122,
}

export enum TaxSystem {
    Osn = 0,
    Usn = 1,
    UsnDr = 2,
    Envd = 3,
    Esn = 4,
    Psn = 5,
}
