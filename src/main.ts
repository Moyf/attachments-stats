import { getLanguage, Plugin } from "obsidian";
import { createSummaryFormatter } from "./i18n/summary";
import type { SummaryFormatter } from "./i18n/types";
import { cachedImageSize, headImageSize, inlineImageSize } from "./image-size";

const GALLERY = ".modal > .modal-content > .attachments-gallery";
const ROW = ":scope > .download-attachment-item";
const FOOTER = ":scope > .modal-button-container";
const FOOTER_CLASS = "attachment-download-stats-footer";
const HEAD_DELAY_MS = 300;
const MAX_HEAD_REQUESTS = 32;
const MAX_CONCURRENT_HEADS = 4;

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
  private readonly ownerWindow: Window;
  private readonly abort = new AbortController();
  private readonly observer: MutationObserver;
  private readonly sizes = new Map<string, number>();
  private readonly attempted = new Set<string>();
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
    this.gallery.addEventListener("load", this.refresh, true);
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
    this.gallery.removeEventListener("load", this.refresh, true);
    this.status.remove();
    this.footer.classList.remove(FOOTER_CLASS);
  }

  private refresh = (): void => {
    if (this.abort.signal.aborted || !this.gallery.isConnected) return;
    const rows = this.gallery.querySelectorAll(ROW);
    let selected = 0;
    let bytes = 0;
    let hasUnknownSize = false;
    for (const row of rows) {
      // is-selected mirrors the host's selection model, including tile clicks
      // and the native checkbox's click/change event ordering.
      if (!row.classList.contains("is-selected")) continue;
      selected++;
      const image = row.querySelector<HTMLImageElement>(":scope > img[src]");
      const size = image ? this.getSize(image) : undefined;
      if (size === undefined) hasUnknownSize = true;
      else bytes += size;
    }
    const text = this.formatSummary(selected, rows.length, hasUnknownSize ? undefined : bytes);
    if (this.status.textContent !== text) this.status.textContent = text;
  };

  private getSize(image: HTMLImageElement): number | undefined {
    const source = image.getAttribute("src");
    if (!source) return undefined;
    const known = this.sizes.get(source);
    if (known !== undefined) return known;

    const size = source.startsWith("data:") ? inlineImageSize(source) : cachedImageSize(image);
    if (size !== undefined) {
      this.sizes.set(source, size);
      return size;
    }
    if (source.startsWith("http://") || source.startsWith("https://")) this.probe(source);
    return undefined;
  }

  private probe(source: string): void {
    if (!this.allowProbes || this.pending >= MAX_CONCURRENT_HEADS
      || this.attempted.size >= MAX_HEAD_REQUESTS || this.attempted.has(source)
      || !URL.canParse(source)) return;
    this.attempted.add(source);
    this.pending++;
    void headImageSize(new URL(source), this.abort.signal, this.ownerWindow)
      .then((size) => {
        if (size !== undefined && !this.sizes.has(source)) this.sizes.set(source, size);
      })
      .catch(() => {
        // A malformed URL or unavailable metadata leaves the size unknown.
      })
      .finally(() => {
        this.pending--;
        this.refresh();
      });
  }
}
