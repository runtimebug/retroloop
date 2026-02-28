# Retro Design System

## Overview

The Retro application uses a modern, accessible design system built with Tailwind CSS and custom CSS variables defined in `app/globals.css`. Supports light and dark mode via `prefers-color-scheme`.

## Color System

### Primary — Indigo

| Variable                | Light   | Dark    |
| ----------------------- | ------- | ------- |
| `--color-primary`       | #6366f1 | #818cf8 |
| `--color-primary-hover` | #4f46e5 | #a5b4fc |
| `--color-primary-light` | #eef2ff | #1e1b4b |
| `--color-primary-muted` | #a5b4fc | #4f46e5 |

### Accent — Teal

| Variable               | Light   | Dark    |
| ---------------------- | ------- | ------- |
| `--color-accent`       | #14b8a6 | #2dd4bf |
| `--color-accent-hover` | #0d9488 | #5eead4 |
| `--color-accent-light` | #f0fdfa | #0f2c2a |
| `--color-accent-muted` | #5eead4 | #0d9488 |

### Semantic Colors

| Variable          | Light   |
| ----------------- | ------- |
| `--color-success` | #22c55e |
| `--color-warning` | #f59e0b |
| `--color-danger`  | #ef4444 |

Each has `-hover` and `-light` variants.

### Background & Surface

| Variable                | Light   | Dark    |
| ----------------------- | ------- | ------- |
| `--color-background`    | #f8fafc | #0f172a |
| `--color-surface`       | #ffffff | #1e293b |
| `--color-surface-hover` | #f1f5f9 | #334155 |
| `--color-elevated`      | #ffffff | #1e293b |

### Text

| Variable                 | Light   | Dark    |
| ------------------------ | ------- | ------- |
| `--color-text-primary`   | #0f172a | #f1f5f9 |
| `--color-text-secondary` | #475569 | #94a3b8 |
| `--color-text-tertiary`  | #64748b | #64748b |
| `--color-text-muted`     | #94a3b8 | #475569 |

### Borders

| Variable               | Light   | Dark    |
| ---------------------- | ------- | ------- |
| `--color-border`       | #e2e8f0 | #334155 |
| `--color-border-hover` | #cbd5e1 | #475569 |
| `--color-divider`      | #f1f5f9 | #1e293b |

### Card Colors (6 variants)

| Name     | Background | Text    | Border  |
| -------- | ---------- | ------- | ------- |
| Mint     | #d1fae5    | #166534 | #86efac |
| Lemon    | #fef9c3    | #854d0e | #fde047 |
| Sky      | #dbeafe    | #1e40af | #93c5fd |
| Rose     | #ffe4e6    | #9f1239 | #fda4af |
| Lavender | #f3e8ff    | #6b21a8 | #d8b4fe |
| Peach    | #ffedd5    | #9a3412 | #fdba74 |

## Shadows

| Variable              | Value                                                                   |
| --------------------- | ----------------------------------------------------------------------- |
| `--shadow-xs`         | `0 1px 2px 0 rgb(0 0 0 / 0.03)`                                         |
| `--shadow-sm`         | `0 1px 3px 0 rgb(0 0 0 / 0.06), 0 1px 2px -1px rgb(0 0 0 / 0.04)`       |
| `--shadow-md`         | `0 4px 6px -1px rgb(0 0 0 / 0.06), 0 2px 4px -2px rgb(0 0 0 / 0.03)`    |
| `--shadow-lg`         | `0 10px 15px -3px rgb(0 0 0 / 0.06), 0 4px 6px -4px rgb(0 0 0 / 0.03)`  |
| `--shadow-xl`         | `0 20px 25px -5px rgb(0 0 0 / 0.06), 0 8px 10px -6px rgb(0 0 0 / 0.03)` |
| `--shadow-card`       | `0 2px 8px rgb(0 0 0 / 0.05)`                                           |
| `--shadow-card-hover` | `0 8px 24px rgb(0 0 0 / 0.08)`                                          |

## Border Radius

| Variable        | Value  |
| --------------- | ------ |
| `--radius-sm`   | 6px    |
| `--radius-md`   | 10px   |
| `--radius-lg`   | 16px   |
| `--radius-full` | 9999px |

## Animation Timings

| Variable            | Value                        |
| ------------------- | ---------------------------- |
| `--transition-fast` | 150ms                        |
| `--transition-base` | 200ms                        |
| `--transition-slow` | 300ms                        |
| `--ease-in-out`     | cubic-bezier(0.4, 0, 0.2, 1) |
| `--ease-out`        | cubic-bezier(0, 0, 0.2, 1)   |

## Typography

| Font       | Usage            |
| ---------- | ---------------- |
| Inter      | Body text        |
| Fraunces   | Headings         |
| Geist Mono | Monospace / code |

## Component Patterns

### Button Variants

1. **Primary**: Indigo background, white text, shadow
2. **Secondary**: White background, border, gray text
3. **Ghost**: Transparent background, hover state
4. **Danger**: Red background, white text, shadow
5. **Outline**: Transparent with indigo border

### Button Sizes

- `sm`: h-9, px-3, py-1.5, text-sm
- `md`: h-10, px-4, py-2, text-sm
- `lg`: h-12, px-6, py-3, text-base

### Accessibility

All components follow WCAG 2.1 AA guidelines:

- Minimum 4.5:1 contrast ratio for text
- Visible focus indicators (`focus-visible:ring-2`)
- Keyboard navigation support
- Screen reader compatibility
- Skip-to-content link
