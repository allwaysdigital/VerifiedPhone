// iOS prints HTML to PDF the way a browser prints a page: background colours
// and images are dropped unless the page asks to keep them. Without this the
// orange headers come out white (with white text on them) on iPhone. Android
// keeps backgrounds either way.
export const PRINT_COLORS_CSS =
  '* { -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }';
