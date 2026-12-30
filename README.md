<p align="center">
  <img src="docs/assets/favicon.svg" alt="currency logo" width="96" height="96">
</p>

<h1 align="center">currency</h1>

<p align="center">
  ISO 4217 currency metadata and country/territory-to-currency lookup for Blood.<br>
  Pure Blood: <code>caps: []</code>, zero FFI, zero <code>unsafe</code>, no dependencies beyond <code>std</code>.
</p>

<p align="center">
  <a href="https://leonibeldev.github.io/blood-currency/"><strong>Documentation</strong></a>
  ·
  <a href="https://leonibeldev.github.io/blood-currency/guide.html">Guide</a>
  ·
  <a href="https://leonibeldev.github.io/blood-currency/api.html">API reference</a>
  ·
  <a href="https://leonibeldev.github.io/blood-currency/data.html">Data &amp; provenance</a>
  ·
  <a href="https://leonibeldev.github.io/blood-currency/blood-reference.html">Blood docs</a>
</p>

Like Java's `Currency.getInstance(Locale)`, you pass a country code and get the currency back, plus ISO 4217 metadata and the reverse currency-to-territories lookup.

## Documentation

The full documentation site is at **[leonibeldev.github.io/blood-currency](https://leonibeldev.github.io/blood-currency/)**:

- [Guide](https://leonibeldev.github.io/blood-currency/guide.html) — install, first lookup, `Option` handling, dual-tender territories, reverse lookup and tests.
- [API reference](https://leonibeldev.github.io/blood-currency/api.html) — every function signature, field, input rule, result matrix and complexity note.
- [Data &amp; provenance](https://leonibeldev.github.io/blood-currency/data.html) — CLDR 49 and ISO 4217 sources, coverage, policy decisions and licenses.
- [Official Blood reference](https://leonibeldev.github.io/blood-currency/blood-reference.html) — curated links to official Blood language, package and CLI documentation.

## Install

```sh
blood pkg add github:LeonibelDev/blood-currency@v0.1.1 --name currency
```

## Example

```blood
test "country to currency" {
    let assert .Some(es) = currency.from_country("ES")
    assert es.code == "EUR"
    assert es.name == "Euro"
    assert es.symbol == .Some("€")
    assert es.minor_units == .Some(2u8)

    let assert .Some(jp) = currency.from_code("jpy")
    assert jp.numeric == 392u16
    assert jp.minor_units == .Some(0u8)
}
```

## API

### `Currency`

`@derive(Eq, Hash, Show)` struct with public fields:

- `code: str`: uppercase three-letter ISO 4217 alphabetic code (`"EUR"`).
- `numeric: u16`: ISO 4217 numeric code (`978u16`).
- `minor_units: Option<u8>`: decimal digits after the separator (`0..=4`); `.None` when ISO 4217 says N.A. (funds and metals such as `XAU`).
- `name: str`: English display name from CLDR (`"Euro"`).
- `symbol: Option<str>`: CLDR English symbol (`"€"`); `.None` when CLDR defines no distinct symbol (for example `XAU`, `XDR`, `CLF`).

### Lookups

- `currency.from_country(country: str) -> Option<Currency>`: primary currency for an ISO 3166-1 alpha-2 or CLDR region code. Input must be exactly two ASCII letters; matching folds ASCII case. Returns `.None` for unknown codes and territories without a currency (such as `AQ`).
- `currency.all_from_country(country: str) -> Vec<Currency>`: every legal-tender currency for the territory, primary first. Empty for unknown codes or territories without a currency.
- `currency.from_code(code: str) -> Option<Currency>`: currency by ISO 4217 alphabetic code. Input must be exactly three ASCII letters; matching folds ASCII case. Returns `.None` for unknown or withdrawn codes.
- `currency.from_numeric(numeric: u16) -> Option<Currency>`: currency by ISO 4217 numeric code.
- `currency.countries(code: str) -> Vec<str>`: sorted territory codes that use the currency as primary or additional legal tender. Empty for unknown codes and non-territorial currencies (such as `XAU`).
- `currency.all() -> Vec<Currency>`: every currency in the table, sorted by alphabetic code (178 entries).

### Multi-currency territories

Seven territories use two legal-tender currencies. `from_country` returns the national currency and `all_from_country` returns both, primary first:

| Territory | Primary | Additional |
|---|---|---|
| `BT` | `BTN` | `INR` |
| `HT` | `HTG` | `USD` |
| `LS` | `LSL` | `ZAR` |
| `NA` | `NAD` | `ZAR` |
| `PA` | `PAB` | `USD` |
| `PS` | `ILS` | `JOD` |
| `ZW` | `ZWG` | `USD` |

## Data and scope

- Currency metadata covers the 178 current ISO 4217 codes (including funds, metals, `XXX` and `XTS`), not withdrawn currencies.
- Territory assignments, English display names and symbols come from Unicode CLDR 49 (`cldr-core/supplemental/currencyData.json` and `cldr-numbers-full/main/en/currencies.json`), the same data family Java's `Currency` uses. Only active legal-tender currencies (`_tender` not `false`) are assigned to territories.
- Numeric codes and ISO minor units come from the ISO 4217 currency lists (List One, as published by SIX Group). `minor_units` follows ISO 4217, so it can differ from CLDR's localized digit convention (for example `AFN` is `2` here).
- For `LS`, CLDR lists `ZAR` before `LSL`; this package treats the national currency `LSL` as primary and keeps `ZAR` as additional tender.
- `XAD` has no CLDR display name or symbol; its name falls back to the ISO 4217 name and its symbol is `.None`.
- English names and symbols only; no locale-aware formatting (use a formatting library for that), no exchange rates, no historic currencies.

## Sources and licenses

- Unicode CLDR 49: Copyright © 1991-2026 Unicode, Inc.; Unicode License V3, full text in [UNICODE-LICENSE.txt](UNICODE-LICENSE.txt).
- ISO 4217 currency lists: published by SIX Group as the ISO 4217 maintenance agency. Numeric codes and minor units are factual data; the table was cross-checked against the lists matched on 2026-12-06 via [datasets/currency-codes](https://github.com/datasets/currency-codes).
- Package code and the table layout are MIT licensed, see [LICENSE](LICENSE).

## Development

Tests live in `tests/currency_tests.blood`.

```sh
blood check
blood test
blood lint
```

`data.blood` is a generated table; edit the lookup code and tests by hand, and regenerate or update the table together with its README source note when bumping CLDR or ISO 4217 data.
