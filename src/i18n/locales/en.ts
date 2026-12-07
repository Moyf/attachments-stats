import type { SummaryMessages } from "../types";

export default {
  selection: (selected, total, singleImage, detail) =>
    `Selected ${selected}/${total} ${singleImage ? "image" : "images"} (${detail})`,
  totalSize: (size) => `total ${size}`,
  unknownSize: "size unknown",
} satisfies SummaryMessages;
