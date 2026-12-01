# SKKM Connector TypeScript

Библиотека `SkkmConnector` — обёртка над REST API для приложений на TypeScript и JavaScript.

## Возможности

- **Полное покрытие REST API Сервера ККМ 4.0**.
- **Объектный доступ к функциям Сервера ККМ** — программисту нет необходимости выполнять запросы к REST API, требуется создать объект `SkkmConnector` и вызывать его методы.

Полный список методов и какие свойства они изменяют — в [Методы](Методы.md). Примеры их использования и вывода — в [Примеры использования.md](Примеры%20использования.md).

## Требования

- Node.js 18+ или браузер с поддержкой fetch и ES-модулей
- Сервер ККМ 4.0 (порт по умолчанию `4398`)
- `Token` — только если на сервере выключен анонимный доступ

## Использование

Один экземпляр `SkkmConnector` — одна рабочая сессия.

1. Задайте подключение: адрес, токен, имя кассы, кассира.
2. Перед новым чеком вызовите `NewCheck` — очистятся позиции, оплаты, покупатель и коррекция. Кассир, `PaymentType` и `TaxVariant` не сбрасываются.
3. Заполните свойства под операцию.
4. Вызовите метод.
5. При ошибке читайте `ErrorCode` и `ErrorDescription`.

```ts
if (!await connector.PrintCheck()) {
    throw new Error(connector.ErrorCode + ": " + connector.ErrorDescription);
}
```

Ограничения:

- коннектор не проверяет состав чека;
- после `Dispose()` экземпляр использовать нельзя.

### Параметры подключения

| Свойство     | Тип    | Обязательный | По умолчанию     | Назначение                                                                                                     |
| ------------ | ------ | ------------ | ---------------- | -------------------------------------------------------------------------------------------------------------- |
| Address      | string | +            | localhost:4398   | Адрес сервера ККМ (`хост` или `хост:порт`). Порт можно опустить — тогда 4398.                                  |
| Token        | string | -            |                  | Токен авторизации (`api_key`). <br>Если включен анонимный доступ к REST API, то указывать токен необязательно. |
| DeviceName   | string | +            |                  | Имя устройства на сервере                                                                                      |
| CashierName  | string | -            |                  | ФИО кассира                                                                                                    |
| CashierVatin | string | -            |                  | ИНН кассира                                                                                                    |
| TerminalId   | string | -            |                  | Идентификатор рабочего места (`terminalId`)                                                                    |

### Примеры

#### Получение подробной информации о ККТ

```ts
import { SkkmConnector } from "RBSoftSkkm";

const connector = new SkkmConnector();
connector.Address = "localhost";
connector.DeviceName = "Emulator";

if (await connector.GetKktInfo()) {
    console.log({
        DeviceFfdVersion: connector.DeviceFfdVersion,
        DeviceFnFfdVersion: connector.DeviceFnFfdVersion,
        DeviceTimeZone: connector.DeviceTimeZone,
        DeviceIsFiscal: connector.DeviceIsFiscal,
        DeviceLineLength: connector.DeviceLineLength,
        DeviceLineLengthPixels: connector.DeviceLineLengthPixels,
        DeviceClass: connector.DeviceClass,
        DeviceSerialNumber: connector.DeviceSerialNumber,
        DeviceFirmwareVersion: connector.DeviceFirmwareVersion,
        DeviceConfigurationVersion: connector.DeviceConfigurationVersion,
        KktLicenses: connector.KktLicenses,
        DriverType: connector.DriverType,
        DriverVendor: connector.DriverVendor,
        DriverVersion: connector.DriverVersion,
    });
} else {
    console.error(connector.ErrorCode, connector.ErrorDescription);
}
```

#### Открытие смены

```ts
import { SkkmConnector } from "RBSoftSkkm";

const connector = new SkkmConnector();
connector.Address = "localhost";
connector.DeviceName = "Emulator";
connector.CashierName = "Иванов И.В.";
connector.CashierVatin = "520205004556";

if (await connector.OpenShift()) {
    console.log({
        DocId: connector.DocId,
        FnFnsUrl: connector.FnFnsUrl,
        FnSerialNumber: connector.FnSerialNumber,
        RnNumber: connector.RnNumber,
        ShiftNumber: connector.ShiftNumber,
        ServerTime: connector.ServerTime,
        FiscalDatetime: connector.FiscalDatetime,
        DeviceFfdVersion: connector.DeviceFfdVersion,
        DeviceFnFfdVersion: connector.DeviceFnFfdVersion,
        DeviceTimeZone: connector.DeviceTimeZone,
        DeviceIsFiscal: connector.DeviceIsFiscal,
        DeviceLineLength: connector.DeviceLineLength,
        DeviceLineLengthPixels: connector.DeviceLineLengthPixels,
        DeviceClass: connector.DeviceClass,
        DeviceModel: connector.DeviceModel,
        DeviceSerialNumber: connector.DeviceSerialNumber,
        DeviceFirmwareVersion: connector.DeviceFirmwareVersion,
        DeviceConfigurationVersion: connector.DeviceConfigurationVersion,
    });
} else {
    console.error(connector.ErrorCode, connector.ErrorDescription);
}
```

#### Чек прихода

```ts
import { SkkmConnector, CheckType, MeasureOfQuantity, SignCalculationObject, SignMethodCalculation, TaxRate, TaxSystem } from "RBSoftSkkm";

const connector = new SkkmConnector();
connector.Address = "localhost";
connector.DeviceName = "Emulator";
connector.CashierName = "Иванов И.В.";
connector.CashierVatin = "520205004556";
connector.NewCheck(CheckType.Sale, TaxSystem.Osn);
connector.AddPosition(
    "Кофе",
    2,
    50,
    100,
    TaxRate.Vat22,
    SignCalculationObject.Goods,
    SignMethodCalculation.FullPayment,
    MeasureOfQuantity.Piece);
connector.Cash = 100;

if (await connector.PrintCheck()) {
    console.log({
        DocId: connector.DocId,
        ServerTime: connector.ServerTime,
        FnFnsUrl: connector.FnFnsUrl,
        FnSerialNumber: connector.FnSerialNumber,
        RnNumber: connector.RnNumber,
        ShiftNumber: connector.ShiftNumber,
        CheckNumber: connector.CheckNumber,
        FiscalDatetime: connector.FiscalDatetime,
        FiscalSign: connector.FiscalSign,
    });
} else {
    console.error(connector.ErrorCode, connector.ErrorDescription);
}
```

## Установка

### Собрать пакет

```sh
npm ci
npm test
npm pack
```

### Подключить npm-пакет

```sh
npm install /путь/RBSoftSkkm-2.1.0.tgz
```

### Подключить локальный проект

Выполните npm run build в каталоге коннектора, затем npm install /путь/SKKMConnectorTS в приложении.

Для сумм с полной точностью C# decimal передавайте `new Decimal("12345678901234567890.12")`. Обычный Date в CorrectionDataDate передаётся в UTC. Для даты без часового пояса используйте ISO-строку. Предыдущий интерфейс доступен из `RBSoftSkkm/legacy` ([руководство](LEGACY.md)).
