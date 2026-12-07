import english from "./locales/en";
import simplifiedChinese from "./locales/zh-Hans";
import type { SummaryFormatter } from "./types";

const KIBIBYTE = 1024;
const MEBIBYTE = KIBIBYTE * KIBIBYTE;

export function createSummaryFormatter(language: string): SummaryFormatter {
  const locale = resolveLocale(language);
  const messages = locale.language === "zh" && locale.maximize().script === "Hans"
    ? simplifiedChinese
    : english;
  const countFormat = new Intl.NumberFormat(locale, { maximumFractionDigits: 0 });
  const sizeFormat = new Intl.NumberFormat(locale, { maximumFractionDigits: 1 });

  return (selected, total, bytes) => {
    let detail = messages.unknownSize;
    if (bytes !== undefined) {
      const size = bytes < MEBIBYTE
        ? `${sizeFormat.format(bytes / KIBIBYTE)} Kb`
        : `${sizeFormat.format(bytes / MEBIBYTE)} Mb`;
      detail = messages.totalSize(size);
    }
    return messages.selection(countFormat.format(selected), countFormat.format(total), total === 1, detail);
  };
}

function resolveLocale(language: string): Intl.Locale {
  try {
    return new Intl.Locale(language.replace(/_/g, "-"));
  } catch {
    return new Intl.Locale("en");
  }
}
