/**
 * Text Alignment Rule — Centers bound text within containers.
 *
 * This rule applies after restoreElements() calculates text dimensions,
 * ensuring all bound text labels are perfectly centered within their containers.
 *
 * ## Lesson Learned: Text Positioning Pipeline
 *
 * Excalidraw text positioning requires a 3-stage approach:
 *
 * 1. **Initial Generation** (transformer):
 *    - Set x, y to estimated positions or null
 *    - Set width, height to null (signals measurement needed)
 *
 * 2. **Dimension Calculation** (restoreElements):
 *    - Measures actual text width/height using browser font APIs
 *    - Updates element dimensions based on font, size, line breaks
 *    - Does NOT recalculate positions for bound text
 *
 * 3. **Position Adjustment** (this rule or post-processing):
 *    - Centers text within container using actual dimensions:
 * x = containerX + (containerWidth - textWidth) / 2
 *      y = containerY + (containerHeight - textHeight) / 2
 *
 * ## Why This Is Necessary
 *
 * - restoreElements() only measures text, it doesn't position it
 * - Estimated positions (text.length * 0.6) are inaccurate
 * - Font metrics vary by font family, weight, and browser
 * - Multi-line text requires line-wrapping calculation
 *
 * ## Auto-Layout Principles
 *
 * This rule implements these core layout principles:
 *
 * - **Bound text centering**: Text within containers is centered both horizontally and vertically
 * - **Container-relative**: Text position is always relative to its container
 * - **Dimension-aware**: Uses actual measured dimensions, not estimates
 * - **Alignment consistency**: All text follows same centering logic
 *
 * NOTE: This rule should be applied AFTER restoreElements() has calculated dimensions.
 * If applied before, width/height will be null and centering cannot be calculated.
 * Pipeline: Generate (null dims) → restoreElements (measure) → this rule (center)
 */

import type { RepresentationRule } from './types';

/**
 * Centers bound text elements within their container elements.
 *
 * Iterates through all text elements with containerId set, finds their
 * parent container, and repositions the text to be centered both
 * horizontally and vertically within the container bounds.
 *
 * @param snapshot - The Excalidraw snapshot to transform
 * @param ctx - Rule context (unused by this rule)
 * @returns Updated snapshot with centered text
 */
export const textAlignment: RepresentationRule = (snapshot, _ctx) => {
    const elements = snapshot.elements.map((el) => {
        if (el.type !== 'text' || !el.containerId) return el;

        const container = snapshot.elements.find((c) => c.id === el.containerId);
        if (!container || container.width == null || container.height == null || el.width == null || el.height == null) return el;

        return {
            ...el,
            x: container.x + (container.width - el.width) / 2,
            y: container.y + (container.height - el.height) / 2,
        };
    });

    return { ...snapshot, elements };
};
