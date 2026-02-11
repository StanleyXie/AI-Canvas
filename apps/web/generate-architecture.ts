#!/usr/bin/env tsx
/**
 * Generate a color-coded architecture diagram for the Human-AI Canvas project.
 *
 * Uses manually positioned nodes for clean, overlap-free layout.
 * Groups are arranged so cross-group arrows travel through gaps, not other groups:
 *
 *   ┌──────── Frontend ─────────┐
 *   │ Chat → Canvas → History   │
 *   └──────────────────────────-┘
 *          ↓ gap (60px)
 *   ┌── Agent ──┐  gap  ┌── Core ──────────┐
 *   │ Orch      │ (70px)│ CSN → ExSnap     │
 *   │ Valid     │  ───→ │      → MermaidP  │
 *   │ Claude    │       └──────────────────-┘
 *   │ GPT       │
 *   └──────────-┘
 *          ↓ gap (70px)
 *   ┌──────── External ────────-┐
 *   │ CC/Cursor → MCP → Tools  │
 *   └──────────────────────────-┘
 *
 * Pipeline: Manual CSN → csnToExcalidraw (L1 + L2 rules) → JSON snapshot
 *
 * L2 rules automatically handle:
 * - Cross-group elbowed arrow routing through gap corridors
 * - Endpoint separation for arrows targeting the same node
 * - Label repositioning on elbowed arrow segments
 */

import { writeFileSync } from 'fs';
import { join } from 'path';
import { csnToExcalidraw } from '@canvas/transformer';
import type { CSNDocument } from '@canvas/csn';

// ──────────────────────────────────────────────────────────────────────────────
// Build CSN document with hand-tuned positions
// ──────────────────────────────────────────────────────────────────────────────

const csn: CSNDocument = {
  version: "1.0",
  canvas: {
    direction: "LR",
    bounds: [1520, 1120],
  },
  nodes: {
    // ── Frontend (top row) ──
    Chat:       { label: "Chat Interface",      shape: "rectangle", pos: [80, 80],   size: [180, 70],  semantic: { color: "blue" } },
    Canvas:     { label: "Excalidraw Canvas",   shape: "rounded",   pos: [360, 80],  size: [210, 70],  semantic: { color: "blue" } },
    History:    { label: "Version History",     shape: "rectangle", pos: [680, 80],  size: [190, 70],  semantic: { color: "blue" } },

    // ── Agent Layer (middle-left) ──
    // Claude/GPT positioned top-right so they don't block Orch→CSN horizontal path
    // Orch in middle-left, Valid bottom-left — arrows to CSN exit right edge cleanly
    Orch:       { label: "Agent Orchestrator",  shape: "rounded",   pos: [80, 400],  size: [220, 70],  semantic: { color: "purple" } },
    Claude:     { label: "Claude API",          shape: "rectangle", pos: [350, 330], size: [140, 70],  semantic: { color: "red" } },
    GPT:        { label: "OpenAI API",          shape: "rectangle", pos: [350, 460], size: [140, 70],  semantic: { color: "red" } },
    Valid:      { label: "Validation Loop",     shape: "diamond",   pos: [80, 560],  size: [280, 110], semantic: { color: "orange" } },

    // ── Core (middle-right) ──
    CSN:        { label: "CSN Document",        shape: "rounded",   pos: [770, 400], size: [160, 70],  semantic: { color: "green" } },
    ExSnap:     { label: "Excalidraw Snapshot", shape: "rounded",   pos: [1060, 340], size: [230, 70], semantic: { color: "green" } },
    MermaidP:   { label: "Mermaid Parser",      shape: "rectangle", pos: [1060, 480], size: [180, 70], semantic: { color: "green" } },

    // ── External (bottom row) ──
    ClaudeCode: { label: "Claude Code",         shape: "rectangle", pos: [80, 880],  size: [150, 70],  semantic: { color: "orange" } },
    Cursor:     { label: "Cursor IDE",          shape: "rectangle", pos: [80, 970],  size: [140, 70],  semantic: { color: "orange" } },
    MCPSrv:     { label: "MCP Server",          shape: "rectangle", pos: [380, 920], size: [140, 70],  semantic: { color: "orange" } },
    Tools:      { label: "canvas_read / write", shape: "rounded",   pos: [680, 920], size: [230, 70],  semantic: { color: "orange" } },
  },
  edges: {
    // Internal: Frontend
    e1:  { from: "Chat",     to: "Canvas",  style: "solid" },
    e2:  { from: "Canvas",   to: "History", style: "solid" },

    // Internal: Agent
    e3:  { from: "Orch",     to: "Valid",   style: "solid" },
    e4:  { from: "Orch",     to: "Claude",  style: "solid" },
    e5:  { from: "Orch",     to: "GPT",     style: "solid" },
    e6:  { from: "Valid",    to: "Orch",    style: "dashed", label: "retry" },

    // Internal: Core
    e7:  { from: "CSN",      to: "ExSnap",   style: "solid" },
    e8:  { from: "MermaidP", to: "CSN",      style: "solid" },

    // Internal: External
    e9:  { from: "ClaudeCode", to: "MCPSrv", style: "dotted" },
    e10: { from: "Cursor",    to: "MCPSrv",  style: "dotted" },
    e11: { from: "MCPSrv",   to: "Tools",   style: "solid" },

    // Cross-group connections (L2 rules handle elbowed routing automatically)
    e12: { from: "Chat",    to: "Orch",   style: "solid",  label: "NL prompt" },
    e13: { from: "Canvas",  to: "CSN",    style: "solid",  label: "edits" },
    e14: { from: "Orch",    to: "CSN",    style: "solid",  label: "generates" },
    e15: { from: "Valid",   to: "CSN",    style: "solid",  label: "valid" },
    e16: { from: "MCPSrv",  to: "CSN",    style: "solid",  label: "read/write" },
  },
  groups: {
    frontend: {
      label: "Frontend - Next.js",
      contains: ["Chat", "Canvas", "History"],
      pos: [30, 30],
      size: [900, 170],
      semantic: { color: "blue" },
    },
    agent: {
      label: "Agent Layer",
      contains: ["Orch", "Valid", "Claude", "GPT"],
      pos: [30, 270],
      size: [530, 470],
      semantic: { color: "purple" },
    },
    core: {
      label: "Core - Transform Pipeline",
      contains: ["CSN", "ExSnap", "MermaidP"],
      pos: [630, 270],
      size: [730, 340],
      semantic: { color: "green" },
    },
    ext: {
      label: "External - MCP",
      contains: ["ClaudeCode", "Cursor", "MCPSrv", "Tools"],
      pos: [30, 810],
      size: [950, 280],
      semantic: { color: "orange" },
    },
  },
};

// ──────────────────────────────────────────────────────────────────────────────
// Transform CSN → Excalidraw (L1 semantic + L2 representation rules)
// ──────────────────────────────────────────────────────────────────────────────

console.log('Transforming CSN → Excalidraw with L1 + L2 rules...');
const snapshot = csnToExcalidraw(csn);

const shapes = snapshot.elements.filter(e => ['rectangle', 'diamond', 'ellipse'].includes(e.type));
const arrows = snapshot.elements.filter(e => e.type === 'arrow');
const texts = snapshot.elements.filter(e => e.type === 'text');
const elbowed = arrows.filter(e => (e as any).elbowed);
console.log(`  Elements: ${snapshot.elements.length} (${shapes.length} shapes, ${arrows.length} arrows [${elbowed.length} elbowed], ${texts.length} texts)`);

// ──────────────────────────────────────────────────────────────────────────────
// Write outputs
// ──────────────────────────────────────────────────────────────────────────────

const outPath = join(process.cwd(), 'public', 'diagram-architecture.json');
writeFileSync(outPath, JSON.stringify(snapshot, null, 2));

const csnPath = join(process.cwd(), 'public', 'architecture.csn.json');
writeFileSync(csnPath, JSON.stringify(csn, null, 2));

console.log(`\nGenerated: ${outPath}`);
console.log(`CSN saved: ${csnPath}`);
console.log('\nView at: http://localhost:3000/architecture');
