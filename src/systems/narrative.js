// ═══════════════════════════════════════════════════════════
// NARRATIVE RESPONSE UTILITIES
// ═══════════════════════════════════════════════════════════

function repairJSON(raw) {
  // 1. Extract from first { to last }
  const start = raw.indexOf('{');
  if (start < 0) return null;
  let str = raw.substring(start);
  const end = str.lastIndexOf('}');
  if (end >= 0) str = str.substring(0, end + 1);

  // 2. Fix unescaped quotes INSIDE string values
  // Strategy: rebuild char by char tracking JSON state
  let result = '';
  let inString = false;
  let escaped = false;
  let depth = 0;
  let afterColon = false;  // are we in a value position?

  for (let i = 0; i < str.length; i++) {
    const ch = str[i];

    if (escaped) {
      result += ch;
      escaped = false;
      continue;
    }

    if (ch === '\\') {
      escaped = true;
      result += ch;
      continue;
    }

    if (ch === '"') {
      if (!inString) {
        inString = true;
        result += ch;
      } else {
        // Peek: is the next non-whitespace char a valid JSON token after a string?
        let j = i + 1;
        while (j < str.length && /\s/.test(str[j])) j++;
        const next = str[j];
        const validAfterString = [',', '}', ']', ':'].includes(next) || j >= str.length;
        if (validAfterString) {
          inString = false;
          result += ch;
        } else {
          // Unescaped quote inside string — escape it
          result += '\\"';
        }
      }
      continue;
    }

    if (!inString) {
      if (ch === '{' || ch === '[') depth++;
      if (ch === '}' || ch === ']') depth--;
    }

    result += ch;
  }

  // 3. Close open strings
  if (inString) result += '"';

  // 4. Remove trailing commas before } or ]
  result = result.replace(/,(\s*[}\]])/g, '$1');

  // 5. Close unclosed brackets/braces
  let opens = 0, openBr = 0;
  let inS = false, esc = false;
  for (const ch of result) {
    if (esc) { esc = false; continue; }
    if (ch === '\\') { esc = true; continue; }
    if (ch === '"') { inS = !inS; continue; }
    if (!inS) {
      if (ch === '{') opens++;
      else if (ch === '}') opens--;
      else if (ch === '[') openBr++;
      else if (ch === ']') openBr--;
    }
  }
  while (openBr > 0) { result += ']'; openBr--; }
  while (opens > 0) { result += '}'; opens--; }

  try {
    return JSON.parse(result);
  } catch(e) {
    return null;
  }
}

// EXTRACT NARRATION FALLBACK
// ─────────────────────────────────────
function extractNarrationFallback(raw) {
  // Try to extract "narration" value even from broken JSON
  // Match: "narration" : "...text..." handling escaped quotes
  const match = raw.match(/"narration"\s*:\s*"((?:[^"\\]|\\.)*)"/s);
  if (match) {
    return match[1]
      .replace(/\\n/g, '\n')
      .replace(/\\"/g, '"')
      .replace(/\\t/g, ' ')
      .replace(/\\\\/g, '\\');
  }

  // Truncated: narration key found but string never closed
  const partial = raw.match(/"narration"\s*:\s*"([\s\S]*)/);
  if (partial) {
    return partial[1]
      .replace(/\\n/g, '\n')
      .replace(/\\"/g, '"')
      .replace(/["}\]]*$/, '')
      .trim();
  }

  return null;
}


// ─────────────────────────────────────
// PARTIAL JSON EXTRACTION (for streaming)
// ─────────────────────────────────────

/**
 * Extract the current value of a string field from a potentially incomplete JSON chunk.
 * Handles strings cut mid-token and escaped quotes.
 */
function extractPartialField(raw, field) {
  if (!raw || typeof raw !== 'string') return null;
  // Match "field": "..." allowing the closing quote to be missing
  const regex = new RegExp(`"${field}"\\s*:\\s*"([\\s\\S]*?)(?:"(?:\\s*[,}\\]])|$)`, 's');
  const match = raw.match(regex);
  if (!match) return null;
  return match[1]
    .replace(/\\n/g, '\n')
    .replace(/\\"/g, '"')
    .replace(/\\t/g, ' ')
    .replace(/\\\\/g, '\\')
    .trim();
}

/**
 * Extract all supported text fields from a partial LLM response for live streaming.
 * Returns an object with the latest string for each field found so far.
 */
function extractPartialResponse(raw) {
  const fields = ['narration', 'dialogue', 'systemMessage', 'memory', 'flashback', 'dream', 'vision', 'revelation', 'whisper', 'time_skip', 'chapter_name', 'scene'];
  const result = {};
  for (const f of fields) {
    const v = extractPartialField(raw, f);
    if (v !== null) result[f] = v;
  }
  return result;
}

export { repairJSON, extractNarrationFallback, extractPartialField, extractPartialResponse };
