import type { DecimalValue } from "./decimal.js";
import * as E from "./enums.js";
import * as M from "./models.js";
import { minDate } from "./json.js";

class OutputState {
    /** Код ошибки сервера. 0 — нет ошибки. */
    ErrorCode: number = 0;
    /** Текст ошибки сервера. */
    ErrorDescription: string = "";
    /** Таблица «ключ — значение — описание»: поле Result ответа, развёрнутое в строки. */
    ReportValues: M.ReportValue[] = [];
    /** Счётчики по типам операций после GetTotals и отчётов о смене — за смену, после GetOverall — необнуляемые. Строка есть только для операции, которую прислал сервер. */
    Counter: M.Counter[] = [];
    /** Список ККТ — GetDeviceList, GetDeviceListByPool. */
    DeviceList: M.DeviceListResponse[] = [];
    /** Лицензии ККТ — ReadDevice. */
    KktLicenses: M.KktLicense[] = [];
    /** Фискальный признак документа. */
    FiscalSign: string = "";
    /** Дата и время документа по часам ФН. */
    FiscalDatetime: Date = minDate();
    /** Номер смены. */
    ShiftNumber: number = 0;
    /** Состояние смены. */
    ShiftState: E.ShiftState | null = null;
    /** Номер фискального документа (ФД). */
    CheckNumber: number = 0;
    /** Номер последнего фискального документа (из выходных параметров смены и отчётов). */
    LastCheckNumber: number = 0;
    /** Номер чека за смену. */
    CheckNumberInShift: number = 0;
    /** Количество кассовых чеков за смену. */
    NumberOfChecks: number = 0;
    /** Количество документов за смену. */
    NumberOfDocuments: number = 0;
    /** Количество чеков и чеков коррекции со всеми признаками расчётов (выходные параметры документа смены). */
    DocumentsCounter: number = 0;
    /** Номер чека закрытия смены. */
    ShiftClosingCheckNumber: number = 0;
    /** Остаток наличных в денежном ящике. */
    CashBalance: DecimalValue = 0;
    /** Необнуляемая сумма продаж — GetOverall. */
    NonZeroSum: DecimalValue = 0;
    /** Сумма внесений за смену. */
    ShiftIncomeSum: DecimalValue = 0;
    /** Количество внесений за смену. */
    ShiftIncomeCount: number = 0;
    /** Сумма выемок за смену. */
    ShiftOutcomeSum: DecimalValue = 0;
    /** Количество выемок за смену. */
    ShiftOutcomeCount: number = 0;
    /** Номер денежного ящика. */
    DrawerNumber: number = 0;
    /** Признак обработки. Вход списков: null — параметр isProcessed не уходит, true / false — фильтр. Выход документа: признак успешной обработки из ответа. */
    IsProcessed: boolean | null = null;
    /** Версия ФФД документа. */
    FnFFDVersion: string = "";
    /** Тип документа. */
    TaskType: E.CheckType | null = null;
    /** Пул документа. */
    PoolId: string = "";
    /** Код результата обработки документа. */
    ResultCode: number = 0;
    /** Описание результата обработки документа. */
    ResultDescription: string = "";
    /** Статус отправки задания на печать. */
    SentToPrint: E.QueueTaskStatus | null = null;
    /** Позиция задания в очереди. */
    NumberInQueue: number = 0;
    /** Размер очереди. */
    QueueSize: number = 0;
    /** Дата и время: постановки задания в обработку (GetTaskStatus) или формирования документа (выходные параметры смены и отчётов — открытие и закрытие смены, X-отчёт, отчёт о расчётах). */
    DateTime: Date | null = null;
    /** Номер ФН. */
    FnSerialNumber: string = "";
    /** Регистрационный номер ККТ (РНМ). */
    RnNumber: string = "";
    /** Адрес сайта ФНС. */
    FnFnsUrl: string = "";
    /** Срок действия ФН. */
    FnValidityDate: string = "";
    /** Остаток ресурса ФН в днях. */
    ResourcesFn: number = 0;
    /** Название организации. */
    OrganizationInfo: string = "";
    /** ИНН организации. */
    FnVatin: string = "";
    /** Наименование ОФД. */
    FnOfdName: string = "";
    /** ИНН ОФД. */
    FnOfdVatin: string = "";
    /** Адрес расчётов. */
    FnSaleAddress: string = "";
    /** Место расчётов. */
    FnSaleLocation: string = "";
    /** Критическая ошибка ФН. */
    FnWarningsIsCriticalError: boolean = false;
    /** Память ФН переполнена. */
    FnWarningsIsMemoryOverflow: boolean = false;
    /** Требуется срочная замена ФН. */
    FnWarningsIsNeedReplacement: boolean = false;
    /** Превышено время ожидания ответа от ОФД. */
    FnWarningsIsOfdTimeout: boolean = false;
    /** Исчерпан ресурс ФН. */
    FnWarningsIsResourceExhausted: boolean = false;
    /** Количество непереданных в ОФД документов. */
    BacklogDocumentsCounter: number | bigint = 0;
    /** Номер первого непереданного документа. */
    BacklogDocumentFirstNumber: number | bigint = 0;
    /** Дата и время первого непереданного документа. */
    BacklogDocumentFirstDateTime: Date | null = null;
    /** ФН присутствует. */
    IsFnPresent: boolean = false;
    /** ФН в состоянии ошибки. */
    IsFnError: boolean = false;
    /** Информационная система маркировки недоступна. */
    IsIsmDisconnected: boolean = false;
    /** Оператор фискальных данных недоступен. */
    IsOfdDisconnected: boolean = false;
    /** Смена открыта. */
    IsShiftOpened: boolean = false;
    /** Смена истекла. */
    IsShiftExpired: boolean = false;
    /** Денежный ящик открыт. */
    IsDrawerOpened: boolean = false;
    /** Наличие чековой ленты. */
    IsCheckPaperPresent: boolean = false;
    /** Наличие контрольной ленты. */
    IsControlPaperPresent: boolean = false;
    /** Сумма выручки за смену. */
    TotalSum: DecimalValue = 0;
    /** Время открытия смены. */
    OpenShiftDate: Date | null = null;
    /** Время на Сервере ККМ: время получения статуса (GetStatus) или документа (печать, отчёты, получение документа). */
    ServerTime: Date = minDate();
    /** Время в часах ККТ. */
    DeviceTime: Date = minDate();
    /** Описание ошибки устройства по данным драйвера. */
    ErrorCodeDescription: string = "";
    /** Статус лицензии Сервера ККМ. */
    LicenseStatus: E.LicenseStatus | null = null;
    /** Модель ККТ. */
    DeviceModel: string = "";
    /** Заводской номер ККТ. */
    DeviceSerialNumber: string = "";
    /** Версия прошивки ККТ. */
    DeviceFirmwareVersion: string = "";
    /** Версия конфигурации прошивки ККТ. */
    DeviceConfigurationVersion: string = "";
    /** Версия ФФД. */
    DeviceFfdVersion: string = "";
    /** Версия ФФД ФН. */
    DeviceFnFfdVersion: string = "";
    /** Тип устройства. */
    DeviceClass: E.DeviceClass | null = null;
    /** Часовая зона ККТ. */
    DeviceTimeZone: E.CheckTimeZone | null = null;
    /** Фискальный режим ККТ. */
    DeviceIsFiscal: boolean = false;
    /** Ширина строки чека в символах. */
    DeviceLineLength: number = 0;
    /** Ширина печатной области в пикселях. */
    DeviceLineLengthPixels: number = 0;
    /** Тип драйвера. */
    DriverType: string = "";
    /** Версия драйвера. */
    DriverVersion: string = "";
    /** Производитель драйвера. */
    DriverVendor: string = "";
    /** Версия Сервера ККМ. */
    ServerVersion: string = "";
    /** Наименование продукта Сервера ККМ. */
    Product: string = "";
    /** Связь с ОИСМ есть на момент запроса. */
    IsmConnected: boolean = false;
    /** Формат кода маркировки корректен. */
    FormatChecking: boolean = false;
    /** Код маркировки проверен фискальным накопителем. */
    Checking: boolean = false;
    /** Результат проверки кода маркировки фискальным накопителем положительный. */
    CheckingResult: boolean = false;
    /** Итог проверки кода маркировки в ОИСМ (поле Result). */
    KmResult: boolean = false;
    /** Статус информации о коде маркировки (тег 2109). */
    StatusInfo: number | null = null;
    /** Код обработки запроса (тег 2105). */
    HandleCode: number = 0;
    /** Статус получения результата от ОИСМ: 0 — получен, 1 — ещё нет, 2 — не может быть получен. */
    RequestStatus: number = 0;
    /** Результат совместной онлайн-проверки одного кода. */
    CodeMarkInfo: M.CodeMarkInfo | null = null;
    /** Код результата обращения к сервису проверки кодов. */
    MarkingAnswerCode: number = 0;
    /** Описание результата проверки кодов. */
    MarkingDescription: string = "";
    /** Идентификатор запроса в сервисе проверки. */
    ReqId: string = "";
    /** Время проверки, Unix-время в миллисекундах. */
    ReqTimestamp: number | bigint = 0;
    /** Статус локального модуля. */
    MarkingModuleStatus: E.LocalModuleStatus | null = null;
    /** Нужно скачать или обновить локальную базу модуля. */
    RequiresDownload: boolean = false;
    /** Время последнего обновления локальной базы. 0 — нет данных. */
    MarkingLastUpdate: number | bigint = 0;
    /** Время последней синхронизации с ГИС МТ. 0 — нет данных. */
    MarkingLastSync: number | bigint = 0;
    /** Проверка выполнена офлайн через локальный модуль. */
    IsCheckedOffline: boolean = false;
    /** Версия локального модуля. */
    MarkingModuleVersion: string = "";
    /** Идентификатор экземпляра локального модуля. */
    MarkingModuleId: string = "";
    /** Адрес локального модуля, к которому было обращение. */
    MarkingServiceUrl: string = "";
    /** Результаты проверки по каждому коду. */
    MarkingCodes: M.CodeMarkInfo[] = [];
}
export class ConnectorState extends OutputState {
    /** Адрес сервера ККМ в виде хост:порт (например, "localhost:4398"). Порт можно опустить — тогда используется 4398. Можно менять между запросами. */
    Address: string = "localhost:4398";
    /** Токен авторизации (заголовок api_key). Можно менять между запросами. */
    Token: string = "";
    /** Идентификатор терминала. */
    TerminalId: string = "";
    /** Имя устройства. */
    DeviceName: string = "";
    /** Имя пула устройств. */
    Pool: string = "";
    /** Имя (ФИО) кассира. Сохраняется между запросами: Clear и NewCheck его не сбрасывают. */
    CashierName: string = "";
    /** ИНН кассира (при наличии). Сохраняется между запросами: Clear и NewCheck его не сбрасывают. */
    CashierVatin: string = "";
    /** Начало периода отбора. Не задано (default) — параметр from в список не уходит. */
    FromDate: Date = minDate();
    /** Конец периода отбора. Не задано (default) — параметр to в список не уходит. */
    ToDate: Date = minDate();
    /** Сумма внесения/выемки. Вход и выход: после CashIn, CashOut, GetCashIn, GetCashOut — фактическая сумма операции из ответа (поле Sum), после GetOverall — наличные в денежном ящике. */
    CashAmount: DecimalValue = 0;
    /** Текст нефискального документа. */
    Text: string = "";
    /** Тип чека / задания. Сохраняется между чеками: Clear и NewCheck его не сбрасывают. */
    PaymentType: E.CheckType = E.CheckType.Sale;
    /** Система налогообложения. Сохраняется между чеками: Clear и NewCheck его не сбрасывают. */
    TaxVariant: E.TaxSystem = E.TaxSystem.Osn;
    /** Часовая зона. */
    TimeZone: E.CheckTimeZone | null = null;
    /** Чек только в электронном виде (без печати на бумаге). true — не печатать; для обычной печати оставляйте false. */
    IsElectronically: boolean = false;
    /** Текст для печати перед товарной частью */
    TextBefore: string = "";
    /** Текст для печати после товарной части чека */
    TextAfter: string = "";
    /** Место проведения расчётов */
    SaleLocation: string = "";
    /** Адрес проведения расчётов */
    SaleAddress: string = "";
    /** Адрес электронной почты отправителя чека */
    SenderEmail: string = "";
    /** Признак применения ККТ при осуществлении расчета в безналичном порядке в сети «Интернет» */
    IsOperationOnline: boolean = false;
    /** Дополнительный реквизит чека (БСО), тег 1192 */
    AdditionalAttribute: string = "";
    /** Идентификатор ФОИВ отраслевого реквизита чека. */
    IndustryAttributeIdentifierFoiv: string = "";
    /** Дата документа-основания отраслевого реквизита чека. */
    IndustryAttributeDocumentDate: string = "";
    /** Номер документа-основания отраслевого реквизита чека. */
    IndustryAttributeDocumentNumber: string = "";
    /** Значение отраслевого реквизита чека. */
    IndustryAttributeAttributeValue: string = "";
    /** Наименование дополнительного реквизита пользователя. */
    UserAttributeName: string = "";
    /** Значение дополнительного реквизита пользователя. */
    UserAttributeValue: string = "";
    /** Дата и время операции операционного реквизита чека. */
    OperationalAttributeDateTime: string = "";
    /** Идентификатор операции операционного реквизита чека. */
    OperationalAttributeOperationID: number | null = null;
    /** Данные операции операционного реквизита чека. */
    OperationalAttributeOperationData: string = "";
    /** Признак агента */
    AgentSign: E.AgentType | null = null;
    /** Операция платёжного агента. */
    PayingAgentOperation: string = "";
    /** Телефон(ы) платёжного агента. */
    PayingAgentPhone: string[] | null = null;
    /** Телефон(ы) оператора по приёму платежей. */
    ReceivePaymentsOperatorPhone: string[] | null = null;
    /** Телефон(ы) оператора перевода. */
    MoneyTransferOperatorPhone: string[] | null = null;
    /** Наименование оператора перевода. */
    MoneyTransferOperatorName: string = "";
    /** Адрес оператора перевода. */
    MoneyTransferOperatorAddress: string = "";
    /** ИНН оператора перевода. */
    MoneyTransferOperatorVatin: string = "";
    /** Наименование поставщика. */
    VendorDataName: string = "";
    /** Телефон(ы) поставщика. */
    VendorDataPhones: string[] | null = null;
    /** ИНН поставщика. */
    VendorDataVatin: string = "";
    /** Наименование организации или фамилия, имя, отчество (при наличии) */
    CustomerInfo: string | null = null;
    /** ИНН покупателя */
    CustomerVatin: string | null = null;
    /** Электронная почта покупателя */
    CustomerEmail: string | null = null;
    /** Номер телефона покупателя */
    CustomerPhone: string | null = null;
    /** Дата рождения покупателя (клиента) в формате "DD.MM.YYYY" */
    CustomerDateOfBirth: string | null = null;
    /** Числовой код страны, гражданином которой является покупатель (клиент). Код страны указывается в соответствии с Общероссийским классификатором стран мира ОКСМ. */
    CustomerCitizenship: string | null = null;
    /** Числовой код вида документа, удостоверяющего личность (ФФД, Таблица 116) */
    CustomerDocumentTypeCode: string | null = null;
    /** Данные документа, удостоверяющего личность */
    CustomerDocumentData: string | null = null;
    /** Адрес покупателя (клиента) */
    CustomerAddress: string | null = null;
    /** Сумма наличной оплаты. */
    Cash: DecimalValue = 0;
    /** Сумма безналичными средствами. */
    ElectronicPayment: DecimalValue = 0;
    /** Сумма предоплатой (зачётом аванса). */
    AdvancePayment: DecimalValue = 0;
    /** Сумма постоплатой (в кредит). */
    Credit: DecimalValue = 0;
    /** Сумма встречным предоставлением. */
    CashProvision: DecimalValue = 0;
    /** Тип коррекции. Не задан — не передаётся. */
    CorrectionDataType: E.CorrectionTypes | null = null;
    /** Описание коррекции. */
    CorrectionDataDescription: string = "";
    /** Дата совершения корректируемого расчёта. Не задана — не передаётся. */
    CorrectionDataDate: Date | string | null = null;
    /** Номер предписания налогового органа (для типа коррекции «По предписанию»). */
    CorrectionDataNumber: string = "";
    /** Сумма расчёта без НДС (коррекция 1.05). */
    SumTaxNone: DecimalValue | null = null;
    /** Сумма НДС 0% (коррекция 1.05). */
    SumTax0: DecimalValue | null = null;
    /** Сумма НДС 5% (коррекция 1.05). */
    SumTax5: DecimalValue | null = null;
    /** Сумма НДС 7% (коррекция 1.05). */
    SumTax7: DecimalValue | null = null;
    /** Сумма НДС 10% (коррекция 1.05). */
    SumTax10: DecimalValue | null = null;
    /** Сумма НДС 18% (коррекция 1.05). */
    SumTax18: DecimalValue | null = null;
    /** Сумма НДС 20% (коррекция 1.05). */
    SumTax20: DecimalValue | null = null;
    /** Сумма НДС 22% (коррекция 1.05). */
    SumTax22: DecimalValue | null = null;
    /** Сумма НДС по расчётной ставке 10/110 (коррекция 1.05). */
    SumTax110: DecimalValue | null = null;
    /** Сумма НДС по расчётной ставке 18/118 (коррекция 1.05). */
    SumTax118: DecimalValue | null = null;
    /** Сумма НДС по расчётной ставке 20/120 (коррекция 1.05). */
    SumTax120: DecimalValue | null = null;
    /** Сумма НДС по расчётной ставке 22/122 (коррекция 1.05). */
    SumTax122: DecimalValue | null = null;
    /** Сумма НДС по расчётной ставке 5/105 (коррекция 1.05). */
    SumTax105: DecimalValue | null = null;
    /** Сумма НДС по расчётной ставке 7/107 (коррекция 1.05). */
    SumTax107: DecimalValue | null = null;
    /** Код маркировки в кодировке Base64 */
    MarkingCode: string = "";
    /** Планируемый статус товара. */
    PlannedStatus: E.MarkingPlannedStatus = E.MarkingPlannedStatus.Sold;
    /** Количество товара */
    Quantity: DecimalValue = 1;
    /** Мера количества предмета расчёта. */
    MeasureOfQuantity: E.MeasureOfQuantity = 0 as E.MeasureOfQuantity;
    /** Числитель дробного количества товара */
    FractionalQuantityNumerator: number = 0;
    /** Знаменатель дробного количества товара. */
    FractionalQuantityDenominator: number = 0;
    /** Не отправлять результат проверки на сервер ОИСМ. */
    NotSendToServer: boolean = false;
    /** Признак ожидания ответа ОИСМ. */
    WaitForResult: boolean = false;
    /** Уникальный код запроса КМ */
    Guid: string = "";
    /** Признак подтверждения кода маркировки. */
    ConfirmationType: E.KmConfirmationType = 0 as E.KmConfirmationType;
    /** Коды маркировки для проверки — одной строкой через запятую: Codes = "код1,код2" . */
    Codes: string = "";
    readonly Positions = new M.PositionTable();
    protected electronicPayments: {
        Amount: DecimalValue;
        PaymentMethod: E.ElectronicPaymentMethod | null;
        Identifiers: string;
        AdditionalInformation: string;
    }[] = [];
    private docId = "";
    protected docIdFromResponse = false;
    /** Идентификатор документа (docId). В ответе — id созданного документа. На входе — id для запросов по документу, а в PrintCheckCorrection105 — id для повторной печати (передаётся, только если задан явно, а не остался от прошлого ответа). */
    get DocId() {
        return this.docId;
    }
    set DocId(value: string) {
        this.docId = value;
        this.docIdFromResponse = false;
    }
    protected resetResponse() {
        Object.assign(this, new OutputState());
        this.CashAmount = 0;
        this.DocId = "";
    }
    /** Добавляет сведения о безналичной оплате в чек; для нескольких оплат вызывается несколько раз. */
    AddElectronicPaymentInfo(
        amount: DecimalValue,
        paymentMethod: E.ElectronicPaymentMethod | null = null,
        identifiers = "",
        additionalInformation = "",
    ) {
        this.electronicPayments.push({
            Amount: amount,
            PaymentMethod: paymentMethod,
            Identifiers: identifiers,
            AdditionalInformation: additionalInformation,
        });
    }
    /** Добавление фискальной строки (товара, услуги) в чек. Обязательны наименование, количество, цена со скидкой, сумма со скидкой, ставка НДС, признак предмета расчёта и признак способа расчёта. Мера количества необязательна. */
    AddPosition(
        name: string,
        quantity: DecimalValue,
        price: DecimalValue,
        sum: DecimalValue,
        tax: E.TaxRate,
        signCalculationObject: E.SignCalculationObject,
        signMethodCalculation: E.SignMethodCalculation,
        measureOfQuantity: E.MeasureOfQuantity | null = null,
    ) {
        const row = this.Positions.Add();
        row.FiscalString = true;
        row.Name = name;
        row.Quantity = quantity;
        row.PriceWithDiscount = price;
        row.SumWithDiscount = sum;
        row.Tax = tax;
        row.SignCalculationObject = signCalculationObject;
        row.SignMethodCalculation = signMethodCalculation;
        row.MeasureOfQuantity = measureOfQuantity;
        return row;
    }
    /** Добавление текстовой строки в документ. */
    AddText(
        text: string,
        font: E.PrintFont = E.PrintFont.Normal,
        alignment: E.PrintAlignment = E.PrintAlignment.Left,
    ) {
        const row = this.Positions.Add();
        row.Text = text;
        row.Font = font;
        row.Alignment = alignment;
        return row;
    }
    /** Добавление картинки в документ. */
    AddPicture(
        value: string,
        alignment: E.PictureAlignment = E.PictureAlignment.Center,
    ) {
        const row = this.Positions.Add();
        row.PictureValue = value;
        row.PictureAlignment = alignment;
        return row;
    }
    /** Добавление разделительной линии в документ. */
    AddSeparatorLine(lineStyle: E.LineStyle = E.LineStyle.Solid) {
        const row = this.Positions.Add();
        row.lineStyle = lineStyle;
        return row;
    }
    /** Добавление штрихкода в документ. Значение — текстом или в Base64: Base64 коннектор определяет сам. */
    AddBarcode(
        type: E.BarcodeType,
        value: string = "",
        alignment: E.PrintAlignment = E.PrintAlignment.Center,
    ) {
        const row = this.Positions.Add();
        row.BarcodeType = type;
        row.BarcodeValue = value;
        row.BarcodeAlignment = alignment;
        return row;
    }
    /** Очищает данные чека. Тип чека, СНО, кассира, данные маркировки и прочие результаты прошлого вызова не сбрасывает. */
    Clear() {
        this.CustomerInfo = "";
        this.CustomerVatin = "";
        this.CustomerEmail = "";
        this.CustomerPhone = "";
        this.CustomerDateOfBirth = "";
        this.CustomerCitizenship = "";
        this.CustomerDocumentTypeCode = "";
        this.CustomerDocumentData = "";
        this.CustomerAddress = "";

        this.SenderEmail = "";
        this.SaleAddress = "";
        this.SaleLocation = "";
        this.TimeZone = null;

        this.UserAttributeName = "";
        this.UserAttributeValue = "";

        this.TextBefore = "";
        this.TextAfter = "";

        this.Positions.Clear();
        this.Counter = [];
        this.electronicPayments.length = 0;

        this.Cash = 0;
        this.ElectronicPayment = 0;
        this.Credit = 0;
        this.AdvancePayment = 0;
        this.CashProvision = 0;

        this.CashAmount = 0;

        this.CorrectionDataType = null;
        this.CorrectionDataDescription = "";
        this.CorrectionDataDate = null;
        this.CorrectionDataNumber = "";
        this.AdditionalAttribute = "";

        this.IsElectronically = false;
        this.IsOperationOnline = false;
        this.AgentSign = null;
        this.PayingAgentOperation = "";
        this.PayingAgentPhone = null;
        this.ReceivePaymentsOperatorPhone = null;
        this.MoneyTransferOperatorPhone = null;
        this.MoneyTransferOperatorName = "";
        this.MoneyTransferOperatorAddress = "";
        this.MoneyTransferOperatorVatin = "";
        this.VendorDataName = "";
        this.VendorDataPhones = null;
        this.VendorDataVatin = "";

        this.OperationalAttributeDateTime = "";
        this.OperationalAttributeOperationData = "";
        this.OperationalAttributeOperationID = null;

        this.IndustryAttributeAttributeValue = "";
        this.IndustryAttributeDocumentDate = "";
        this.IndustryAttributeDocumentNumber = "";
        this.IndustryAttributeIdentifierFoiv = "";

        this.ShiftNumber = 0;
        this.CheckNumber = 0;
        this.FromDate = minDate();
        this.ToDate = minDate();
        this.IsProcessed = null;
        this.FiscalDatetime = minDate();
        this.ErrorCode = 0;
        this.ErrorDescription = "";

        this.SumTax0 =
            this.SumTax5 =
            this.SumTax7 =
            this.SumTax10 =
            this.SumTax18 =
            this.SumTax20 =
            this.SumTax22 =
            this.SumTaxNone =
                null;
        this.SumTax105 =
            this.SumTax107 =
            this.SumTax110 =
            this.SumTax118 =
            this.SumTax120 =
            this.SumTax122 =
                null;
    }
    /** Очищает предыдущий чек и задаёт тип операции, систему налогообложения и, если переданы, кассира. */
    NewCheck(
        paymentType: E.CheckType,
        taxVariant: E.TaxSystem,
        cashierName: string = "",
        cashierVatin: string = "",
    ) {
        this.Clear();
        this.PaymentType = paymentType;
        this.TaxVariant = taxVariant;
        if (cashierName.length > 0) this.CashierName = cashierName;
        if (cashierVatin.length > 0) this.CashierVatin = cashierVatin;
    }
}
