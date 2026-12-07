import type { SummaryMessages } from "../types";

export default {
  selection: (selected, total, singleImage) =>
    [`Selected ${selected}/${total} ${singleImage ? "image" : "images"} (`, ")"],
  totalSizePrefix: "total ",
  unknownSize: "size unknown",
  subtotalHint: (available, unknown, estimated) => estimated
    ? `Sizes available (including estimates): ${available}. Still unknown: ${unknown}.`
    : `Known sizes: ${available}. Still unknown: ${unknown}.`,
} satisfies SummaryMessages;
