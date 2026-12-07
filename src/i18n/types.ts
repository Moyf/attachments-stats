export interface SummaryMessages {
  selection(selected: string, total: string, singleImage: boolean, detail: string): string;
  totalSize(size: string): string;
  unknownSize: string;
}

export type SummaryFormatter = (selected: number, total: number, bytes: number | undefined) => string;
