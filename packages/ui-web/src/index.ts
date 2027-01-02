/**
 * Web UI primitives for Neo Studio Platform.
 *
 * Button, Input and other L1 UI primitives. Restyle point for the web
 * apps (apps/erp-web). Design tokens from config-typescript; styled with
 * Tailwind. Uses logical CSS properties (start/end) — never ml/pl.
 */
export { Button } from "./components/button.js";
export { Input } from "./components/input.js";
export { Select } from "./components/select.js";
export { Card } from "./components/card.js";
export { Table } from "./components/table.js";
export { Modal } from "./components/modal.js";
export { Toast, EmptyState, ErrorState, Skeleton } from "./components/feedback.js";
