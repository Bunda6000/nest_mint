# ADR-039: Amounts in hundredths (cents)

**Status:** Accepted · **Date:** 2026-12-08

**Context:** Users around the world need cents (12.50), but money logic must stay in exact integers (ADR-008). Amounts were whole denars in `INTEGER` columns named `*_mkd`.

**Decision:**

- Every amount is stored and sent as an integer number of **hundredths** of the user's currency: 12.50 is `1250`. This applies to all currencies, including JPY, so there is one rule and no per-currency table.
- Columns are `BIGINT` (the largest allowed amounts no longer fit in 32 bits) and are named `*_minor`; fields are `*Minor` everywhere (API, shared, engine, web). Migration `20261208120000_amounts_in_hundredths` multiplies existing data by 100, recreates the range checks with the bounds × 100 and was tested on a copy with sample data, including the largest allowed amounts.
- The API only talks in hundredths. The web app converts at the edge: `parseAmount` (typed text → hundredths; accepts `1250`, `1,250.50`, `1.250,50`, `12,5`; "1,250" and "1.250" are thousands; more than two decimals are refused) and `formatMoney` (hundredths → text; cents are shown only when they are not zero).
- Repositories convert `BigInt` to `number` when reading; amounts stay far below 2^53.
- Engine thresholds are in hundredths (for example the smallest category worth a trim suggestion is 3,000 units = `300_000`). Rounding in loans and the health score now happens to the hundredth.
- The Excel import reads whole units from the sheet and multiplies by 100.
- Messages built on the server (coach, savings ideas) format hundredths with `formatMinor` and carry no currency name; the screen adds the user's currency.

**Consequences:**

- Existing data keeps its numbers (5,000 MKD stays 5,000 MKD, now stored as `500000`).
- `NEXT_STEP_ROUNDING_MINOR` and similar constants must always be read as hundredths.
- A currency without minor units (JPY) can still hold 0.50; the form does not forbid it.
