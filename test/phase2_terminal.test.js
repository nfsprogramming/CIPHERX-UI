const assert = require("assert");

// Test 1: Multiline newline sanitization for raw PTY
function sanitizeForPty(text) {
    if (!text) return "";
    return text.replace(/\r\n/g, "\r").replace(/\n/g, "\r");
}

assert.strictEqual(sanitizeForPty("foo\r\nbar\r\nbaz"), "foo\rbar\rbaz", "CRLF should be converted to CR");
assert.strictEqual(sanitizeForPty("foo\nbar\nbaz\n"), "foo\rbar\rbaz\r", "LF should be converted to CR");
assert.strictEqual(sanitizeForPty("mixed\r\nline\nanother\r\n"), "mixed\rline\ranother\r", "Mixed linebreaks converted to CR");
assert.strictEqual(sanitizeForPty("single_line"), "single_line", "Single line without newline untouched");
console.log("✓ Test 1: PTY newline sanitization passed");

// Test 2: Custom Key Event Handler Logic
function testKeyHandler(event, hasSelection) {
    let didCopy = false;
    let didPaste = false;
    let didSelectAll = false;

    const fakeClipboard = {
        copy: () => { didCopy = true; return true; },
        paste: () => { didPaste = true; return true; },
        selectAll: () => { didSelectAll = true; return true; }
    };

    const isCtrlOrMeta = event.ctrlKey || event.metaKey;
    const isShift = event.shiftKey;
    const isAlt = event.altKey;
    const key = event.key;
    const code = event.code;

    // 1. Copy: Ctrl+C (with active selection) or Ctrl+Shift+C
    if (isCtrlOrMeta && !isAlt) {
        if (!isShift && (key === "c" || key === "C" || code === "KeyC")) {
            if (hasSelection) {
                fakeClipboard.copy();
                return { handled: false, didCopy, didPaste, didSelectAll }; // false tells xterm to NOT send \x03
            }
            return { handled: true, didCopy, didPaste, didSelectAll }; // true allows xterm to send \x03 (SIGINT)
        }

        if (isShift && (key === "C" || key === "c" || code === "KeyC")) {
            if (hasSelection) {
                fakeClipboard.copy();
            }
            return { handled: false, didCopy, didPaste, didSelectAll };
        }

        // 2. Paste: Ctrl+V or Ctrl+Shift+V
        if (key === "v" || key === "V" || code === "KeyV") {
            fakeClipboard.paste();
            return { handled: false, didCopy, didPaste, didSelectAll };
        }

        // 3. Select All: Ctrl+Shift+A
        if (isShift && (key === "A" || key === "a" || code === "KeyA")) {
            fakeClipboard.selectAll();
            return { handled: false, didCopy, didPaste, didSelectAll };
        }
    }

    // 4. Shift+Insert (classic terminal paste)
    if (isShift && !isCtrlOrMeta && !isAlt && (key === "Insert" || code === "Insert")) {
        fakeClipboard.paste();
        return { handled: false, didCopy, didPaste, didSelectAll };
    }

    return { handled: true, didCopy, didPaste, didSelectAll };
}

// Case A: Ctrl+C without selection -> should return handled: true (allows SIGINT)
const sigintRes = testKeyHandler({ ctrlKey: true, shiftKey: false, altKey: false, key: "c", code: "KeyC" }, false);
assert.strictEqual(sigintRes.handled, true, "Ctrl+C without selection must pass through to xterm for SIGINT");
assert.strictEqual(sigintRes.didCopy, false, "Ctrl+C without selection must not copy");

// Case B: Ctrl+C WITH selection -> should return handled: false (intercepts, copies, prevents SIGINT)
const copyRes = testKeyHandler({ ctrlKey: true, shiftKey: false, altKey: false, key: "c", code: "KeyC" }, true);
assert.strictEqual(copyRes.handled, false, "Ctrl+C with selection must be intercepted");
assert.strictEqual(copyRes.didCopy, true, "Ctrl+C with selection must invoke clipboard.copy");

// Case C: Ctrl+Shift+C with selection -> intercepts, copies
const shiftCopyRes = testKeyHandler({ ctrlKey: true, shiftKey: true, altKey: false, key: "C", code: "KeyC" }, true);
assert.strictEqual(shiftCopyRes.handled, false, "Ctrl+Shift+C must be intercepted");
assert.strictEqual(shiftCopyRes.didCopy, true, "Ctrl+Shift+C must invoke clipboard.copy");

// Case D: Ctrl+V -> intercepts, pastes
const pasteRes = testKeyHandler({ ctrlKey: true, shiftKey: false, altKey: false, key: "v", code: "KeyV" }, false);
assert.strictEqual(pasteRes.handled, false, "Ctrl+V must be intercepted");
assert.strictEqual(pasteRes.didPaste, true, "Ctrl+V must invoke clipboard.paste");

// Case E: Ctrl+Shift+V -> intercepts, pastes
const shiftPasteRes = testKeyHandler({ ctrlKey: true, shiftKey: true, altKey: false, key: "V", code: "KeyV" }, false);
assert.strictEqual(shiftPasteRes.handled, false, "Ctrl+Shift+V must be intercepted");
assert.strictEqual(shiftPasteRes.didPaste, true, "Ctrl+Shift+V must invoke clipboard.paste");

// Case F: Shift+Insert -> intercepts, pastes
const shiftInsertRes = testKeyHandler({ ctrlKey: false, shiftKey: true, altKey: false, key: "Insert", code: "Insert" }, false);
assert.strictEqual(shiftInsertRes.handled, false, "Shift+Insert must be intercepted");
assert.strictEqual(shiftInsertRes.didPaste, true, "Shift+Insert must invoke clipboard.paste");

// Case G: Ctrl+Shift+A -> intercepts, selects all
const selectAllRes = testKeyHandler({ ctrlKey: true, shiftKey: true, altKey: false, key: "A", code: "KeyA" }, false);
assert.strictEqual(selectAllRes.handled, false, "Ctrl+Shift+A must be intercepted");
assert.strictEqual(selectAllRes.didSelectAll, true, "Ctrl+Shift+A must invoke clipboard.selectAll");

// Case H: Regular typing (e.g. key 'a') -> passes through
const normalKeyRes = testKeyHandler({ ctrlKey: false, shiftKey: false, altKey: false, key: "a", code: "KeyA" }, false);
assert.strictEqual(normalKeyRes.handled, true, "Normal keypress must pass through to terminal");
assert.strictEqual(normalKeyRes.didCopy, false);
assert.strictEqual(normalKeyRes.didPaste, false);

console.log("✓ Test 2: Key handler logic and shortcuts verified");
console.log("ALL PHASE 2 UNIT TESTS PASSED!");
