export interface SummaryMessages {
  selection(selected: string, total: string, singleImage: boolean): readonly [prefix: string, suffix: string];
  totalSizePrefix: string;
  unknownSize: string;
  subtotalHint(available: string, unknown: string, estimated: boolean): string;
}

interface FormattedSummary {
  prefix: string;
  suffix: string;
  subtotal?: { size: string; hint: string };
}

export type SummaryFormatter = (
  selected: number, total: number, bytes: number, unknown: number, estimated: boolean,
) => FormattedSummary;
