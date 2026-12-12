# ADR-056: Similar shop names and hints from the name in the bank import

Status: accepted

## Context

A shop appears on a statement under many spellings ("TINEKS MT PR.BR.", "TINEX MARKET 12", "MAKPETROL AD", "MAKPETROL"). Rules were matched on the exact key, so an answer the person had already given came back as a new question. Names also often say what the shop does ("BLOK KAFE", "RESTORAN …") and nothing used that on this page.

## Decision

For a group the person has not answered yet, the page fills in a category in this order, and says where it came from after the date:

1. A saved rule for the exact key ("Remembered from before").
2. An answer given a moment ago to a similar name on the same page ("Like a similar name you set"), so one answer fills the whole family of names.
3. A saved rule for a similar name (same note).
4. A word in the name that says what the shop does, using the same word lists as the bill scanner ("Suggested from “kafe”").

Similar means every word of the shorter key appears in the longer key, at least one of them is four letters or more, and a word may differ at its last letter or two when it is five letters or longer ("tinex" and "tineks"). Skip is never copied. The person can change any prefilled answer. Only keys with a saved or just-given answer are used, so a guess is never treated as something the person said.

## Consequences

- Fewer repeated questions; the number still open drops as soon as one family member is answered.
- A wrong guess shows its reason and costs one tap to change. Saving with "remember" stores the choice shown, as before.
- The matching is local, pure and tested in `similarMerchant.test.ts`.

## Colours

The category field of each bank line is coloured by who filled it: amber when nothing is chosen yet, blue when the app filled it in (a saved rule, a similar name, a word in the name, or money in as income), green when the person chose it. A small legend above the list names the three colours. The colours are drawn with the field's `data-tone` and have a rule for the glass look in `looks.css`.
