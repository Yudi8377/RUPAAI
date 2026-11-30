---
version: alpha
name: "RUPAAI"
description: "Simulator-first salon modules with routed specialist agents; only hair color and experimental face overlays have local visual previews."
colors:
  primary: "#11110F"
  background: "#181815"
  surface: "#20201B"
  text: "#F4F0E8"
  muted: "#AAA69B"
  accent: "#C9AA76"
  border: "rgba(240,232,213,0.13)"
typography:
  sans:
    fontFamily: "'DM Sans Variable', 'DM Sans', sans-serif"
  mono:
    fontFamily: "ui-monospace, monospace"
rounded:
  DEFAULT: "0.25rem"
  sm: "0.125rem"
  md: "0.25rem"
  lg: "0.5rem"
spacing:
  section-gap: "3rem"
  page-max: "80rem"
components:
  button: {}
  card: {}
  dialog: {}
---
# RUPAAI Design System

## Overview

### Creative North Star
A contemporary independent hair atelier: editorial portraiture, dark salon interiors, warm metallic details, and calm, deliberate controls. The design should feel considered and premium without implying that a mock preview is a photorealistic AI result.

### Product context and register
- **Current job:** A user can open any of 14 service-specific modules, use live/capture/photo modes, try local hair-color or face overlays where supported, and request a consented text consultation from the matching specialist-agent profile.
- **Paid audience, target market, and evidence:** Not confirmed by the product owner; no market-validation evidence is recorded here.
- **Locale(s) and language policy:** Indonesian interface copy with common English hair-fashion terms where natural.
- **Usage scene:** Responsive desktop and mobile browser; each service offers live camera, selfie capture, or local photo, all user initiated. Local JPG/PNG/WebP photos are limited to 10 MB and resized client-side. Consultation text reaches the configured AI provider only after explicit consent; images stay local.
- **Register:** Consumer-facing prototype; specialist modules help prepare a consultation but do not replace salon assessment, booking, or a licensed professional.
- **Memorable signature:** Warm champagne-gold accents on charcoal with editorial serif headlines.
- **Restraint:** Camera controls, privacy information, and product limitations must remain obvious.
- **Anti-references:** Neon cyberpunk, generic purple AI gradients, excessive glass effects, and fake AI progress states.
- **Token ownership/runtime mapping:** This file documents the initial visual system; CSS variables in src/styles.css are the runtime source for the current starter.

## Colors
Charcoal surfaces support low-distraction camera viewing. Champagne gold marks selected choices and premium services. Text and controls maintain contrast against their surfaces. Camera permission, errors, and selection state must be visible.

## Typography
DM Sans handles controls and explanatory copy. Playfair Display supplies editorial display headings. Georgia/system fallbacks keep the page usable if remote fonts fail.

## Layout
The landing page links to 14 shareable specialist modules; each has a three-mode camera/photo panel and category-specific consultation form, collapsing to one column on small screens. Camera access remains opt-in and there is a standalone-tab retry for embedded permission failures. Hair-color and face overlays are local experiments; all other visual capabilities must remain labeled as references unless a validated model is integrated.

## Elevation & Depth
Use subtle borders and restrained shadow. The live preview is the visual focus; do not add glass blur that reduces clarity.

## Shapes
Mostly squared editorial surfaces with small radii; circular camera and swatch indicators are semantic.

## Components
Buttons and module links expose focus-visible states; camera modes use pressed state and a group label. Service modules identify their specialist and safety scope. Camera/model status, consent, and failures are announced in text. Consultation forms disclose that only consented text may be sent; media is local. Installation guidance uses dialog semantics, keyboard focus management, and an explicit close action.

## Motion
Short transitions are used only for hover feedback. Reduced-motion preferences disable transitions and smooth scrolling.

## Content and data visualization
Copy distinguishes local hair-color segmentation, makeup/brow overlays, text-agent consultation, sample landmarks, and reference-only services. Never describe a module as a certified/international standard, diagnosis, booking menu, or photorealistic haircut/nail/body replacement unless that capability is proven.

## Do's and Don'ts
- **Do:** Ask permission only after a user action.
- **Do:** Keep camera frames and selected photo pixels in-browser; clearly disclose external runtime/model and AI text-provider requests.
- **Do:** Send consultation text only after explicit user consent; never include image/frame payloads in the text-agent request.
- **Do:** Stop camera tracks when camera is disabled or the page unmounts, and release photo object URLs when the user clears the selection.
- **Don't:** Upload camera frames or selected photos silently.
- **Don't:** label catalog selection as finished AI hair rendering.
