import type { SummaryMessages } from "../types";

export default {
  selection: (selected, total, _singleImage, detail) => `已选 ${selected}/${total} 张（${detail}）`,
  totalSize: (size) => `共 ${size}`,
  unknownSize: "大小未知",
} satisfies SummaryMessages;
