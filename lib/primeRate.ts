// Bank prime loan rate from the Federal Reserve's H.15 release: public data, no API key.
// The package below is H.15 "Weekly Averages (Fed Funds, Prime and Discount rates)". Weeks end on Wednesday and
// prime moves the day after an FOMC Wednesday, so a week's average is the rate itself; only an unscheduled move
// mid-week gives a blended average, which is why the value is rounded to the nearest 0.25.

export type PrimeRate = {
  /** Percent per year, e.g. 7.25. */
  rate: number;
  /** Week-ending date of the observation (YYYY-MM-DD). */
  asOf: string;
};

export const H15_PRIME_URL =
  "https://www.federalreserve.gov/datadownload/Output.aspx?rel=H15&series=8e83f7f17c5cea4d190d85ae6737639f&lastobs=4&from=&to=&filetype=csv&label=include&layout=seriescolumn&type=package";

const PRIME_SERIES = "RIFSPBLP_N.WW";

/** Latest prime rate in an H.15 package CSV, or null if the column or a value is missing. */
export function parsePrimeCsv(csv: string): PrimeRate | null {
  const rows = csv
    .trim()
    .split(/\r?\n/)
    .map((line) => line.split(",").map((cell) => cell.replace(/^"|"$/g, "").trim()));
  const header = rows.findIndex((r) => r[0] === "Time Period");
  if (header < 0) return null;
  const col = rows[header].indexOf(PRIME_SERIES);
  if (col < 0) return null;

  for (let i = rows.length - 1; i > header; i--) {
    const [date, ...rest] = rows[i];
    const value = Number(rest[col - 1]);
    if (/^\d{4}-\d{2}-\d{2}$/.test(date) && Number.isFinite(value) && value > 0) {
      return { rate: Math.round(value * 4) / 4, asOf: date };
    }
  }
  return null;
}
