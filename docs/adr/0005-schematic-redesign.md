# ADR 0005: "The Schematic" redesign

Date: 2 December 2026. Status: accepted.

> **Update (2 Dec 2026):** Superseded in part. The site uses two font families, Fraunces and Geist. Geist Mono has been removed, and course codes no longer depend on it. The test count in this record is historical; run `npm test` for the current count.

## Context

The previous design was accurate and accessible but every interior page was the same stack of white cards; it read as a document, not a portfolio.

## Decision

Rebuild the visual layer and templates from scratch around one idea: the site is a circuit. A signal trace connects sections on every page; research threads are schematic components on it; heroes are oscilloscope panels. New type (Fraunces, Geist), layered CSS, five-item navigation (Group merged into Teaching, Experience into About, with redirects), case-study template with a chapter rail.

## Kept

Astro 7 static output, all data files, build-time charts and MathML, the hash-based CSP, and all 70 tests.

## Consequences

Two new dependencies (font packages, OFL). One small script for the chapter rail and one for copying the email address. Old routes /group and /experience redirect.
