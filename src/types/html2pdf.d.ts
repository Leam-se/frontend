declare module "html2pdf.js" {
  interface Worker { set(o: unknown): Worker; from(el: HTMLElement): Worker; save(): Promise<void> }
  const html2pdf: () => Worker;
  export default html2pdf;
}
