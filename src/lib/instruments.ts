/**
 * Investment presets: each fills the tax and exit cost that the law sets for that kind of
 * investment (individual Indonesian taxpayers). Presets never fill the return: market returns
 * change all the time and are not set by law.
 *
 * Source: docs/research/2026-11-30-calculator-inputs.md, section 2 (rules as of 30 Nov 2026).
 * When a rule changes, update it here, with its date and legal basis.
 */

export type InstrumentId =
  | "mutualFund"
  | "deposit"
  | "govBonds"
  | "corpBonds"
  | "stocks"
  | "gold"
  | "p2p"
  | "crypto"
  | "custom";

export interface Instrument {
  id: InstrumentId;
  label: string;
  /** Final tax taken from each return payment, in percent. */
  tax: number;
  /** One-time cost on the final balance when cashing out (tax on the sale value), in percent. */
  exit: number;
  /** One line shown under the menu: what the preset does, in plain words. */
  note: string;
  /** Legal basis, for maintainers. */
  basis: string;
}

export const INSTRUMENTS: readonly Instrument[] = [
  {
    id: "mutualFund",
    label: "Mutual fund",
    tax: 0,
    exit: 0,
    note: "No tax for you. Fund returns already include the fund's own tax and fees.",
    basis: "UU PPh Pasal 4(3) huruf i; tax inside the fund already reduces its NAV",
  },
  {
    id: "deposit",
    label: "Time deposit / savings",
    tax: 20,
    exit: 0,
    note: "20% tax on each interest payment. LPS guarantees deposits paying up to 3.75% (Oct 2026 to Jan 2027).",
    basis: "PP 131/2000; PMK 212/PMK.03/2018; LPS guarantee rate for 1 Oct 2026 to 31 Jan 2027",
  },
  {
    id: "govBonds",
    label: "Government bonds (ORI, SBR, SR, ST)",
    tax: 10,
    exit: 0,
    note: "10% tax on each coupon.",
    basis: "PP 91/2021",
  },
  {
    id: "corpBonds",
    label: "Corporate bonds",
    tax: 10,
    exit: 0,
    note: "10% tax on each coupon.",
    basis: "PP 91/2021",
  },
  {
    id: "stocks",
    label: "Stocks",
    tax: 0,
    exit: 0.1,
    note: "0.1% tax on the sale value when you sell. Assumes dividends are reinvested (tax-free).",
    basis: "PP 41/1994 jo. PP 14/1997; dividends: UU HPP, PMK 18/2021",
  },
  {
    id: "gold",
    label: "Gold",
    tax: 0,
    exit: 0.25,
    note: "0.25% tax on the sale value when you sell (above Rp10 million).",
    basis: "PMK 51/2025 and PMK 52/2025",
  },
  {
    id: "p2p",
    label: "P2P lending",
    tax: 15,
    exit: 0,
    note: "15% tax on each interest payment. Your final tax may differ.",
    basis: "PMK 69/PMK.03/2022 (PPh 23, not final)",
  },
  {
    id: "crypto",
    label: "Crypto",
    tax: 0,
    exit: 0.21,
    note: "0.21% tax on the sale value when you sell (local exchange).",
    basis: "PMK 50/2025",
  },
  {
    id: "custom",
    label: "Custom",
    tax: 0,
    exit: 0,
    note: "Set your own tax and costs.",
    basis: "",
  },
];

export const instrumentById = (id: InstrumentId): Instrument =>
  INSTRUMENTS.find((i) => i.id === id) ?? (INSTRUMENTS[0] as Instrument);

export const isInstrumentId = (v: unknown): v is InstrumentId =>
  typeof v === "string" && INSTRUMENTS.some((i) => i.id === v);
