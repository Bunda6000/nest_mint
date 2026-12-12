# ADR-048: Download my data

Status: accepted, 12 Dec 2026

## Context

People should be able to take their own data with them (data portability, and a Play Store and
privacy expectation). Importing spreadsheets exists; exporting did not.

## Decision

- `GET /export` returns the signed-in person's expenses and income, plus their currency, as JSON.
  It reads only rows of that user (the repositories already scope by user id).
- The web app turns it into two CSV files on the device (Settings, "Your data"): expenses and income.
  Amounts are written in whole currency units. Text starting with `= + - @` gets a leading quote so
  a spreadsheet never runs it as a formula. A byte order mark keeps Cyrillic and accents readable
  in Excel.
- Nothing is stored on the server for the download.

## Not included yet

Goals, bills and loans. They can be added to the same endpoint later.
