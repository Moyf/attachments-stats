import { getLanguage, Plugin } from "obsidian";
import { createSummaryFormatter } from "./i18n/summary";
import type { SummaryFormatter } from "./i18n/types";
import { headImageSize, inlineImageSize, MAX_CONCURRENT_HEADS } from "./image-size";
import type { HeadResult } from "./image-size";

const GALLERY = ".modal > .modal-content > .attachments-gallery";
const ROW = ":scope > .download-attachment-item";
const FOOTER = ":scope > .modal-button-container";
const FOOTER_CLASS = "attachment-download-stats-footer";
const HEAD_DELAY_MS = 300;
const MAX_HEAD_REQUESTS = 32;
let nextHintId = 0;

interface ProbeDiagnostics {
  rows: number;
  known: number;
  estimated: number;
  outcomes: Record<string, number>;
}

export default class AttachmentsStats extends Plugin {
  private readonly formatSummary = createSummaryFormatter(getLanguage());
  private documents = new Map<Document, { observer: MutationObserver; summaries: Map<Element, ModalSummary> }>();

  onload(): void {
    const workspace = this.app.workspace;
    this.watch(workspace.containerEl.ownerDocument);
    this.registerEvent(workspace.on("window-open", (_workspaceWindow, win) => this.watch(win.document)));
    this.registerEvent(workspace.on("window-close", (_workspaceWindow, win) => this.unwatch(win.document)));
    workspace.iterateAllLeaves((leaf) => this.watch(leaf.view.containerEl.ownerDocument));
  }

  onunload(): void {
    for (const doc of this.documents.keys()) this.unwatch(doc);
  }

  /** Local developer diagnostics for open dialogs; never includes request URLs or headers. */
  getProbeDiagnostics(): ProbeDiagnostics[] {
    return [...this.documents.values()].flatMap(({ summaries }) =>
      [...summaries.values()].map((summary) => summary.getProbeDiagnostics()));
  }

  private watch(doc: Document): void {
    if (this.documents.has(doc) || !doc.defaultView) return;
    const summaries = new Map<Element, ModalSummary>();
    const scan = () => {
      for (const [gallery, summary] of summaries) {
        if (gallery.isConnected && summary.footer.isConnected) continue;
        summary.destroy();
        summaries.delete(gallery);
      }
      for (const gallery of doc.querySelectorAll(GALLERY)) {
        if (summaries.has(gallery)) continue;
        const rows = Array.from(gallery.querySelectorAll(ROW));
        // A second stock gallery uses the same row class for local
        // attachments, but it contains embeds rather than direct images.
        if (rows.length === 0 || !rows.every((row) => row.querySelector(":scope > img[src]"))) continue;
        const footer = gallery.parentElement?.parentElement?.querySelector<HTMLElement>(FOOTER);
        if (!footer?.querySelector(":scope > button.mod-cancel") || !footer.querySelector(":scope > button.mod-cta")) continue;
        summaries.set(gallery, new ModalSummary(gallery, footer, this.formatSummary));
      }
    };
    const observer = new MutationObserver((records) => {
      if (records.some(touchesModal)) scan();
    });
    observer.observe(doc.body, { childList: true, subtree: true });
    this.documents.set(doc, { observer, summaries });
    scan();
  }

  private unwatch(doc: Document): void {
    const state = this.documents.get(doc);
    if (!state) return;
    state.observer.disconnect();
    for (const summary of state.summaries.values()) summary.destroy();
    this.documents.delete(doc);
  }
}

function touchesModal(record: MutationRecord): boolean {
  const selector = ".modal-container";
  if ((record.target as Element).closest?.(selector)) return true;
  return [...record.addedNodes, ...record.removedNodes].some((node) => {
    if (node.nodeType !== Node.ELEMENT_NODE) return false;
    const element = node as Element;
    return element.matches(selector) || !!element.querySelector(selector);
  });
}

class ModalSummary {
  private readonly status: HTMLElement;
  private readonly prefix: Text;
  private readonly suffix: Text;
  private readonly subtotal: HTMLElement;
  private readonly subtotalSize: HTMLElement;
  private readonly subtotalHint: HTMLElement;
  private readonly ownerWindow: Window;
  private readonly abort = new AbortController();
  private readonly observer: MutationObserver;
  private readonly inlineSizes = new Map<string, number>();
  private readonly probes = new Map<string, HeadResult | { kind: "pending" }>();
  private pending = 0;
  private probeDelay: number | undefined;
  private allowProbes = false;

  constructor(
    private readonly gallery: Element,
    readonly footer: HTMLElement,
    private readonly formatSummary: SummaryFormatter,
  ) {
    this.ownerWindow = footer.win;
    footer.classList.add(FOOTER_CLASS);
    this.status = footer.createDiv({
      cls: "attachment-download-stats-summary",
      attr: { role: "status", "aria-live": "polite" },
    });
    footer.prepend(this.status);
    const doc = footer.ownerDocument;
    this.prefix = doc.createTextNode("");
    this.suffix = doc.createTextNode("");
    this.status.append(this.prefix);
    this.subtotal = this.status.createSpan({ cls: "attachment-download-stats-subtotal" });
    const hintId = `attachment-download-stats-hint-${++nextHintId}`;
    this.subtotalSize = this.subtotal.createSpan({ attr: { tabindex: "0", "aria-describedby": hintId } });
    this.subtotalHint = this.subtotal.createSpan({
      cls: "attachment-download-stats-hint",
      attr: { id: hintId, role: "tooltip" },
    });
    this.status.append(this.suffix);
    this.observer = new MutationObserver(this.refresh);
    this.observer.observe(gallery, {
      attributes: true,
      attributeFilter: ["class", "src"],
      childList: true,
      subtree: true,
    });
    this.refresh();
    this.probeDelay = this.ownerWindow.setTimeout(() => {
      this.allowProbes = true;
      this.refresh();
    }, HEAD_DELAY_MS);
  }

  destroy(): void {
    this.abort.abort();
    this.ownerWindow.clearTimeout(this.probeDelay);
    this.observer.disconnect();
    this.status.remove();
    this.footer.classList.remove(FOOTER_CLASS);
  }

  getProbeDiagnostics(): ProbeDiagnostics {
    const rows = this.gallery.querySelectorAll(ROW);
    const outcomes: Record<string, number> = {};
    let known = 0;
    let estimated = 0;
    for (const row of rows) {
      const source = row.querySelector(":scope > img[src]")?.getAttribute("src");
      const hasSize = !!source && this.inlineSizes.has(source);
      if (hasSize) known++;
      const result = source ? this.probes.get(source) : undefined;
      if (result?.kind === "estimated") estimated++;
      const outcome = result ? describeProbe(result) : hasSize ? "not-needed" : "not-attempted";
      outcomes[outcome] = (outcomes[outcome] ?? 0) + 1;
    }
    return { rows: rows.length, known, estimated, outcomes };
  }

  private refresh = (): void => {
    if (this.abort.signal.aborted || !this.gallery.isConnected) return;
    const rows = this.gallery.querySelectorAll(ROW);
    let selected = 0;
    let bytes = 0;
    let unknown = 0;
    let estimated = false;
    for (const row of rows) {
      // is-selected mirrors the host's selection model, including tile clicks
      // and the native checkbox's click/change event ordering.
      if (!row.classList.contains("is-selected")) continue;
      selected++;
      const source = row.querySelector(":scope > img[src]")?.getAttribute("src");
      const size = source ? this.getSize(source) : undefined;
      if (!size) unknown++;
      else {
        bytes += size.bytes;
        estimated ||= size.estimated;
      }
    }
    const { prefix, suffix, subtotal } = this.formatSummary(selected, rows.length, bytes, unknown, estimated);
    if (this.prefix.data !== prefix) this.prefix.data = prefix;
    if (this.suffix.data !== suffix) this.suffix.data = suffix;
    this.subtotal.hidden = !subtotal;
    const size = subtotal?.size ?? "";
    const hint = subtotal?.hint ?? "";
    if (this.subtotalSize.textContent !== size) this.subtotalSize.textContent = size;
    if (this.subtotalHint.textContent !== hint) this.subtotalHint.textContent = hint;
  };

  private getSize(source: string): { bytes: number; estimated: boolean } | undefined {
    if (source.startsWith("data:")) {
      const bytes = this.inlineSizes.get(source) ?? inlineImageSize(source);
      if (bytes === undefined) return undefined;
      this.inlineSizes.set(source, bytes);
      return { bytes, estimated: false };
    }
    const result = this.probes.get(source);
    if (result?.kind === "estimated") return { bytes: result.bytes, estimated: true };
    if (/^https?:\/\//.test(source)) this.probe(source);
    return undefined;
  }

  private probe(source: string): void {
    if (!this.allowProbes || this.pending >= MAX_CONCURRENT_HEADS
      || this.probes.size >= MAX_HEAD_REQUESTS || this.probes.has(source)
      || !URL.canParse(source)) return;
    this.probes.set(source, { kind: "pending" });
    this.pending++;
    void headImageSize(new URL(source), this.abort.signal, this.ownerWindow)
      .catch((): HeadResult => ({ kind: "connection-error" }))
      .then((result) => {
        if (this.abort.signal.aborted) return;
        this.probes.set(source, result);
      })
      .finally(() => {
        this.pending--;
        this.refresh();
      });
  }
}

function describeProbe(result: HeadResult | { kind: "pending" }): string {
  switch (result.kind) {
    case "estimated": return "head-estimate";
    case "not-attempted": return `not-attempted:${result.reason}`;
    case "http-status": return `http-status:${result.status}`;
    case "rejected-headers": return `rejected-headers:${result.reasons.join(",")}`;
    default: return result.kind;
  }
}
