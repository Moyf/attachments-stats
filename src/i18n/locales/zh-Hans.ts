import type { SummaryMessages } from "../types";

export default {
  selection: (selected, total) => [`已选 ${selected}/${total} 张（`, "）"],
  totalSizePrefix: "共 ",
  unknownSize: "大小未知",
  subtotalHint: (available, unknown, estimated) => estimated
    ? `其中 ${available} 张有大小（含估算），仍有 ${unknown} 张未知`
    : `其中 ${available} 张已知，仍有 ${unknown} 张未知`,
} satisfies SummaryMessages;
