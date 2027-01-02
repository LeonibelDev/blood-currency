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
  ·
  <a href="https://leonibeldev.github.io/blood-currency/es/">Español</a>
</p>

`currency` is a static, pure-Blood lookup package for ISO 4217 currency data. Pass a territory code such as `"ES"` and get its primary currency (`EUR`); pass an alphabetic or numeric ISO 4217 code and get the full metadata record. Like Java's `Currency.getInstance(Locale)`, but with `Option` returns, no JVM, no locale parsing, and no runtime data files.

- **178** current ISO 4217 currencies, including funds, metals and special codes.
- **255** territories mapped to a primary currency, including CLDR regions such as `EU` and `XK`.
- **7** territories with two legal-tender currencies, exposed through `all_from_country`.
- **6** lookup functions and **1** public struct. No global state, no I/O, no host capabilities.

## Quick start

Requires Blood (`blood --version`; verified with **0.0.27**).

```sh
blood new demo-currency
cd demo-currency
blood pkg add github:LeonibelDev/blood-currency@v0.1.1 --name currency
```

Replace `main.blood` with:

```blood
namespace demo_currency

pub fn main() needs { std.sys.Stdio } fails { std.sys.IoError } {
    let message: str = match currency.from_country("ES") {
        .Some(cur) => {
            let symbol: str = match cur.symbol {
                .Some(s) => s,
                .None => cur.code.clone(),
            }
            "ES -> ${cur.code} (${cur.name}, ${symbol})\n"
        },
        .None => "ES -> no currency\n",
    }
    std.sys.Stdio.write_out(message)?
}
```

Run it:

```sh
blood run
```

```text
ES -> EUR (Euro, €)
```

No `import` is needed: once the dependency is installed, the package namespace is available as `currency`.

> The `--name currency` flag is required because the repository is named `blood-currency`, which is not a valid Blood package identifier. This tells the package manager to expose the dependency under the name `currency`.

## Quick use

These tests exercise the public API end to end. Save them as `tests/currency_usage_tests.blood` in the project created above and run `blood test`.

```blood
namespace demo_currency.tests

test "country lookup" {
    let assert .Some(es) = currency.from_country("ES")
    assert es.code == "EUR"
    assert es.numeric == 978u16
    assert es.minor_units == .Some(2u8)
    assert es.name == "Euro"
    assert es.symbol == .Some("€")

    assert currency.from_country("es") == currency.from_country("ES")
    assert currency.from_country("AQ").is_none()
    assert currency.from_country("UK").is_none()
}

test "missing metadata is explicit" {
    let assert .Some(xau) = currency.from_code("XAU")
    assert xau.minor_units == .None
    assert xau.symbol == .None

    let assert .Some(clf) = currency.from_code("CLF")
    assert clf.minor_units == .Some(4u8)
    assert clf.symbol == .None
}

test "alphabetic and numeric codes" {
    let assert .Some(jpy) = currency.from_code("jpy")
    assert jpy.numeric == 392u16
    assert jpy.minor_units == .Some(0u8)
    assert jpy.symbol == .Some("¥")

    let assert .Some(eur) = currency.from_numeric(978u16)
    assert eur.code == "EUR"

    let assert .Some(all) = currency.from_numeric(8u16)
    assert all.code == "ALL"

    assert currency.from_code("ZWL").is_none()
    assert currency.from_numeric(0u16).is_none()
}

test "multi-currency territories" {
    let assert .Some(ls) = currency.from_country("LS")
    assert ls.code == "LSL"

    let tenders = currency.all_from_country("ls")
    assert tenders.len() == 2u64
    assert tenders[0].code == "LSL"
    assert tenders[1].code == "ZAR"

    assert currency.all_from_country("AQ").is_empty()
}

test "reverse lookup and full list" {
    let eur = currency.countries("EUR")
    assert eur.len() == 40u64
    assert eur.contains("ES")
    assert eur.contains("XK")
    assert currency.countries("XAU").is_empty()

    let all = currency.all()
    assert all.len() == 178u64
    assert all[0].code == "AED"
    assert all[all.len() - 1u64].code == "ZWG"
}
```

## Install details

`blood pkg add` writes the Git dependency into `package.blood`:

```blood
deps: [
    Dep {
        name: "currency",
        source: .Git {
            url: "https://github.com/LeonibelDev/blood-currency.git",
            tag: "v0.1.1",
        },
    },
]
```

Pin it and check your project:

```sh
blood pkg lock
blood check
```

`blood pkg lock` resolves the tag to an exact commit and writes `package.lock`. The package itself declares no capabilities and no dependencies:

```blood
Package {
    name: "currency"
    version: "0.1.1"
    src: "."
    caps: []
}
```

## API reference

All public items live in the `currency` namespace.

### `Currency`

```blood
@derive(Eq, Hash, Show)
pub struct Currency {
    pub code: str
    pub numeric: u16
    pub minor_units: Option<u8>
    pub name: str
    pub symbol: Option<str>
}
```

| Field | Type | Meaning | Example |
|---|---|---|---|
| `code` | `str` | Uppercase ISO 4217 alphabetic code. | `"EUR"` |
| `numeric` | `u16` | ISO 4217 numeric code without zero padding. | `978u16` |
| `minor_units` | `Option<u8>` | Decimal digits after the separator (`0`–`4`); `.None` when ISO 4217 says N.A. | `.Some(2u8)` |
| `name` | `str` | English display name from CLDR 49; ISO fallback for `XAD`. | `"Euro"` |
| `symbol` | `Option<str>` | CLDR English symbol; `.None` when CLDR defines no distinct symbol. | `.Some("€")` |

Lookup results are owned values: strings are cloned from static tables, so a `Currency` can be stored, compared with `==`, hashed, or placed in a `Vec`, `Set` or `Map`. `Currency` derives `Eq`, `Hash` and `Show`; it is not `Copy`.

### Lookups

| Function | Returns | Purpose |
|---|---|---|
| `from_country(country: str)` | `Option<Currency>` | Primary currency for a territory (ISO 3166-1 alpha-2 or CLDR region code). |
| `all_from_country(country: str)` | `Vec<Currency>` | Every legal-tender currency for a territory, primary first. |
| `from_code(code: str)` | `Option<Currency>` | Currency by three-letter ISO 4217 alphabetic code. |
| `from_numeric(numeric: u16)` | `Option<Currency>` | Currency by ISO 4217 numeric code. |
| `countries(code: str)` | `Vec<str>` | Sorted territory codes that use a currency as primary or additional legal tender. |
| `all()` | `Vec<Currency>` | All 178 currencies, sorted by alphabetic code (`AED` … `ZWG`). |

### Metadata examples

| Code | Numeric | `minor_units` | `name` | `symbol` |
|---|---:|---|---|---|
| `EUR` | `978` | `.Some(2u8)` | Euro | `.Some("€")` |
| `USD` | `840` | `.Some(2u8)` | US Dollar | `.Some("$")` |
| `JPY` | `392` | `.Some(0u8)` | Japanese Yen | `.Some("¥")` |
| `GBP` | `826` | `.Some(2u8)` | British Pound | `.Some("£")` |
| `BHD` | `48` | `.Some(3u8)` | Bahraini Dinar | `.Some("BHD")` |
| `CLF` | `990` | `.Some(4u8)` | Chilean Unit of Account (UF) | `.None` |
| `XAU` | `959` | `.None` | Gold | `.None` |
| `XAD` | `396` | `.Some(2u8)` | Arab Accounting Dinar | `.None` |
| `XXX` | `999` | `.None` | Unknown Currency | `.Some("¤")` |

### Multi-currency territories

Seven territories use two legal-tender currencies. `from_country` returns the national currency; `all_from_country` returns both with the primary first.

| Territory | Primary | Additional |
|---|---|---|
| `BT` | `BTN` | `INR` |
| `HT` | `HTG` | `USD` |
| `LS` | `LSL` | `ZAR` |
| `NA` | `NAD` | `ZAR` |
| `PA` | `PAB` | `USD` |
| `PS` | `ILS` | `JOD` |
| `ZW` | `ZWG` | `USD` |

For `LS`, CLDR lists `ZAR` before `LSL`. This package promotes the national currency `LSL` to primary and keeps `ZAR` as additional tender. Both `countries("LSL")` and `countries("ZAR")` reflect that policy.

## Input rules and edge cases

- **Exact length:** territory inputs are exactly **2 ASCII letters**; currency inputs are exactly **3 ASCII letters**. Anything else returns `.None` or an empty `Vec`.
- **ASCII-only case folding:** `"es"`, `"eS"` and `"ES"` resolve identically; same for `"jpy"` / `"JPY"`. There is no Unicode case mapping, trimming, locale parsing or fuzzy matching.
- **Missing is not an error:** unknown, malformed and no-tender inputs return `.None` (or `[]`) instead of failing.
- **No active tender:** `AQ`, `ZZ` and the other CLDR regions without active tender return `.None`; `all_from_country` and `countries` return empty vectors.
- **Not a region code:** `"UK"` returns `.None` — use `"GB"`. Three-letter territory mistakes such as `"ESP"` fail the length check.
- **Withdrawn currencies:** the table only contains current ISO 4217 codes; withdrawn codes such as `ZWL` return `.None`.
- **Numeric lookup is an integer:** `from_numeric(8u16)` resolves `ALL`; there is no zero-padding string form.
- **Optional fields are real:** 13 codes have `minor_units: .None` (`XAG`, `XAU`, `XBA`, `XBB`, `XBC`, `XBD`, `XDR`, `XPD`, `XPT`, `XSU`, `XTS`, `XUA`, `XXX`). 24 codes have `symbol: .None` (`BOV`, `CHE`, `CHW`, `CLF`, `COU`, `MXV`, `SVC`, `USN`, `UYI`, `UYW`, `VED`, `XAD`, `XAG`, `XAU`, `XBA`, `XBB`, `XBC`, `XBD`, `XDR`, `XPD`, `XPT`, `XSU`, `XTS`, `XUA`). Always handle `.None`.
- **`XAD` fallback:** CLDR has no display name or symbol for `XAD`; `name` falls back to the ISO 4217 name `Arab Accounting Dinar` and `symbol` is `.None`.
- **Symbols are raw CLDR strings:** some are glyphs (`€`, `£`, `¥`), some are codes (`AED`, `BHD`), and `XOF` contains a narrow no-break space. Do not assume one grapheme or one font glyph.

### Complexity and allocation

| Function | Lookup | Result allocation |
|---|---|---|
| `from_country` | `O(log 255)` binary search | None in the zero-allocation lookup test. |
| `all_from_country` | `O(log 255 + 7)` | Allocates the returned `Vec<Currency>`. |
| `from_code` | `O(log 178)` binary search | None in the zero-allocation lookup test. |
| `from_numeric` | `O(178)` linear scan | None in the zero-allocation lookup test. |
| `countries` | `O(255 + 7 + K log K)` | Allocates the returned `Vec<str>`; `K` is at most 40 (`EUR`). |
| `all` | `O(178)` | Allocates and clones all rows. |

A `@budget(max_heap_allocs: 0)` test covers representative `from_country`, `from_code` and `from_numeric` lookups. Vector-returning functions allocate their results by design.

## Data and coverage

| Property | Count / policy |
|---|---|
| Current ISO 4217 currencies | **178** (`AED` through `ZWG`) |
| Territories with a primary currency | **255** |
| Dual-tender territories | **7** (`BT`, `HT`, `LS`, `NA`, `PA`, `PS`, `ZW`) |
| Codes used as territory tenders | **153** |
| ISO codes not assigned to a territory | **25** (funds, metals and special codes such as `CLF`, `XAU`, `XDR`, `XTS`, `XXX`) |
| CLDR regions with no active tender | **11** (`AQ`, `BU`, `CP`, `CS`, `DD`, `SU`, `TP`, `YD`, `YU`, `ZR`, `ZZ`) |
| Codes without `minor_units` | **13** |
| Codes without `symbol` | **24** |

### Sources

| Part | Source | Notes |
|---|---|---|
| Territories | Unicode CLDR 49 — `cldr-core/supplemental/currencyData.json` | Active legal-tender entries only (`_tender` is not `false`, no end date). Includes CLDR regions such as `EU`, `XK`, `AC`, `DG`, `EA`, `IC`, `TA`. |
| Names & symbols | Unicode CLDR 49 — `cldr-numbers-full/main/en/currencies.json` | English `displayName` and `symbol`. |
| Numeric codes & minor units | ISO 4217 List One (SIX Group) | Cross-checked on **2026-12-06** via `datasets/currency-codes` `codes-all.csv`. |

### Data policies

- **Current currencies only.** Withdrawn rows are excluded; funds, metals and special codes remain available through `from_code`, `from_numeric` and `all`.
- **ISO minor units win.** `minor_units` follows ISO 4217 rather than CLDR's localized digit preference. CLDR specifies `0` digits for 15 codes where ISO 4217 specifies `2` (or `3` for `IQD` and `YER`): `AFN`, `ALL`, `COP`, `HUF`, `IDR`, `IQD`, `IRR`, `KPW`, `LAK`, `LBP`, `MGA`, `MMK`, `SOS`, `SYP`, `YER`.
- **National currency is primary.** For the seven dual-tender territories, `from_country` returns the national currency; `LS` is an explicit override over CLDR's `ZAR`-first order.
- **English only.** Names and symbols are English. There is no locale-aware formatting, pluralization, exchange-rate conversion or historic currency data.
- **Static tables.** `data.blood` contains three sorted tables: `CURRENCIES` (178 rows), `REGIONS` (255 primary rows) and `SECONDARY_REGIONS` (7 additional-tender rows). No runtime downloads, parsing or global state.

## Development

```sh
blood check    # type and ownership check
blood test     # unit, metadata, consistency and budget tests
blood lint     # soundness, style and dead-code lints
```

Tests live in `tests/currency_tests.blood` and currently pass 11 tests, including ASCII case folding, malformed inputs, metadata values, dual-tender territories, reverse-mapping consistency across all 178 rows, and zero-allocation budget checks.

`data.blood` is a generated table. Edit `currency.blood` and the tests by hand; regenerate or update `data.blood` together with the source notes and counts in this README and on the [data page](https://leonibeldev.github.io/blood-currency/data.html) when refreshing CLDR or ISO 4217 data.

## Documentation and official Blood

Full documentation: **[leonibeldev.github.io/blood-currency](https://leonibeldev.github.io/blood-currency/)** · **[Español](https://leonibeldev.github.io/blood-currency/es/)**

- [Guide](https://leonibeldev.github.io/blood-currency/guide.html) — installation, lookups, `Option` handling, region codes, testing and patterns.
- [API reference](https://leonibeldev.github.io/blood-currency/api.html) — every function, field, input rule, result matrix and complexity note.
- [Data & provenance](https://leonibeldev.github.io/blood-currency/data.html) — sources, coverage, policy decisions and licenses.
- [Official Blood reference](https://leonibeldev.github.io/blood-currency/blood-reference.html) — curated links to official Blood language, package and CLI documentation.

Official Blood resources:

- Website: <https://blood-lang.org/>
- Repository: <https://github.com/anomalyco/blood>
- Docs index for agents: <https://blood-lang.org/llms.txt>
- Local CLI docs: `blood guide`, `blood guide std`, `blood guide list`, `blood --help-all`
- Integration proposal for first-party `pkg/currency`: [anomalyco/blood#12440](https://github.com/anomalyco/blood/issues/12440)

## License and notices

- Package code and table layout: **MIT**, see [LICENSE](LICENSE).
- Unicode CLDR 49 data: Copyright © 1991–2027 Unicode, Inc.; **Unicode License V3**, full text in [UNICODE-LICENSE.txt](UNICODE-LICENSE.txt).
- ISO 4217 currency lists: published by SIX Group as the ISO 4217 maintenance agency. Numeric codes and minor units are factual data; the cross-check source is [datasets/currency-codes](https://github.com/datasets/currency-codes).

This is community documentation for the `currency` package, not an official Blood publication.
