/**
 * How a touch sample behaves when a gesture is cut short, undone or done by key. Written for this catalog.
 * Only samples from the six trial batches that passed (24 pages each, same brief with and without the rules):
 * drag and swipe edge cases 97/124 -> 124/124; accordion, segmented control and tree 41/52 -> 52/52;
 * streaming answer, live status and step wizard 39/52 -> 50/52;
 * autosave and inline edit 22/32 -> 32/32 (the command palette was already full, so it has none);
 * mind map, offline banner and file dropzone 40/48 -> 48/48 (the dropzone gained one page only). Menus, toasts and loading buttons missed the bar twice, so they have no rules here;
 * add an id only after it passes the same trial.
 */
const RULES = {
  "drag-commit": "Decide on release from where the finger is at that moment (offset plus current velocity), never from the farthest point it reached. Below the threshold, or when the drag is cancelled (pointercancel), spring back and change nothing. Lock to one axis after a few pixels so scrolling never triggers it.",
  "gesture-alternative": "Give every gesture a visible or focusable control that does the same thing with a tap or a key.",
  "overlay-focus": "On open, move focus inside. Esc closes. On close, return focus to the control that opened it.",
  "less-motion": "With prefers-reduced-motion, reach the end state at once or with a short fade, without sliding across the screen.",
  "drag-direct": "Keep the grabbed point under the finger with no easing during the drag. Save the new value on release; if the drag is cancelled (pointercancel) or Esc is pressed, restore the value from before the drag.",
  "single-flight": "Run the action once per gesture: ignore new triggers while it is running, and always return to rest when it ends, including on failure.",
  "closed-tells": "A closed header still tells what matters inside: a short summary, a count, or the error text itself. Start with the section that needs action open.",
  "open-in-place": "Opening or closing a section never moves the header that was just tapped; correct the scroll if content above it changes height. Leave other sections open unless one choice replaces another.",
  "closed-inert": "Each header is a button with aria-expanded. Content of a closed section cannot be reached with Tab (hidden or inert).",
  "one-choice": "Build it as one radio group: one Tab stop, arrow keys move the choice and apply it at once.",
  "keep-place": "Remember the scroll position of every view and restore it when the person comes back to that view.",
  "last-wins": "The last choice wins: move the selection at once, and ignore a slower answer that belongs to an earlier choice.",
  "parent-tells": "A collapsed parent shows in words the most urgent status among everything hidden below it, with the count.",
  "two-targets": "Opening a branch and selecting a row are two separate targets, each at least 44px; opening never changes the selection.",
  "tree-keys": "Right arrow opens the focused branch, Left arrow closes it, Up and Down move between visible rows. Reopening a parent restores the branches that were open inside it.",
  "say-the-step": "The moment the request is sent, say in words what is happening (for example \"Reading 3 files\") and change the words as the work moves on. When it takes longer than a few seconds, show the elapsed seconds.",
  "stop-keeps": "Stop, or a connection that breaks, keeps the text already received, marks the answer as unfinished, and offers one tap to continue or ask again.",
  "no-yank": "Follow new text only while the reader is at the bottom. The first upward touch move or wheel turn stops the following at once, before the next piece of text arrives; do not judge by scroll position alone, because fast text pulls it back. Show a button back to the newest text.",
  "pulse-live-only": "Only an item that is working right now moves. Finished, waiting and failed items are still, and every state is also written in words. With prefers-reduced-motion nothing loops: a still dot and the word.",
  "stale-signal": "Show when each item last reported. When nothing has arrived for longer than expected, stop the pulse and say the information is old instead of pretending it is live.",
  "waiting-first": "Put items that wait for the person first and say what they are asked to do.",
  "back-keeps": "Going back, or to a finished step, keeps every answer. Finished steps can be tapped; steps not reached yet cannot.",
  "error-to-field": "Check a step when the person leaves it: stay on the step, write the problem beside the field and move focus to the first one.",
  "submit-once": "The last button sends once however often it is tapped. If sending fails, keep all answers and let the person send again.",
  "saved-is-true": "Say saved only when the newest text has reached the server. Text typed while a save is running is saved right after it, and the status stays unsaved until then.",
  "save-failed": "When a save fails, keep the text, say it is not saved, and offer a retry; never show an old saved mark.",
  "no-half-syllable": "Do not save while an input method is composing; wait for compositionend.",
  "cancel-restores": "Esc restores the old text. An empty value is not saved: keep the field open and say why.",
  "failed-reopens": "If saving fails, keep the field open with what was typed and put the reason beside it.",
  "focus-stays-here": "After saving or cancelling, focus returns to the item that was edited, not to the top of the page.",
  "branch-count": "A collapsed branch shows how many leaves it hides.",
  "branch-anchored": "Opening or closing a branch keeps the tapped node where it is on the screen; the other nodes make room. No two nodes ever overlap, also with everything open and with long names.",
  "branch-button": "Each branch is a button with aria-expanded that works with Enter.",
  "queue-offline": "While offline, accept what the person sends, keep it in the list and mark it as waiting to send. When the connection returns, send each waiting item once, in order, without another tap.",
  "calm-banner": "Wait about a second before showing the banner, so a short drop does not flash it. When the connection is back, say so briefly and leave.",
  "banner-no-cover": "The banner takes its own space; it never covers the input, the send button or the newest message.",
  "file-by-file": "Each file has its own state: waiting, progress, done or failed. A failed file has its own retry and never stops the others.",
  "reject-by-name": "Name every file that was refused and why, and still accept the good files from the same pick.",
  "cancel-upload": "Cancel really stops that upload. Clear the file input after every pick so the same file can be picked again.",
};
const BY_ID = {
  "swipe-to-delete": ["drag-commit", "gesture-alternative", "less-motion"],
  "bottom-sheet": ["drag-commit", "overlay-focus", "less-motion"],
  "swipe-card-stack": ["drag-commit", "gesture-alternative", "less-motion"],
  "range-slider-tooltip": ["drag-direct", "gesture-alternative", "less-motion"],
  "pull-to-refresh": ["drag-commit", "single-flight", "less-motion"],
  "reorder-list": ["drag-direct", "gesture-alternative", "less-motion"],
  "accordion": ["closed-tells", "open-in-place", "closed-inert"],
  "segmented-control": ["one-choice", "keep-place", "last-wins"],
  "tree-view": ["parent-tells", "two-targets", "tree-keys"],
  "typewriter-stream": ["say-the-step", "stop-keeps", "no-yank"],
  "status-pulse": ["pulse-live-only", "stale-signal", "waiting-first"],
  "step-wizard": ["back-keeps", "error-to-field", "submit-once"],
  "autosave-indicator": ["saved-is-true", "save-failed", "no-half-syllable"],
  "inline-edit": ["cancel-restores", "failed-reopens", "focus-stays-here"],
  "mind-map": ["branch-count", "branch-anchored", "branch-button"],
  "offline-banner": ["queue-offline", "calm-banner", "banner-no-cover"],
  "file-dropzone": ["file-by-file", "reject-by-name", "cancel-upload"],
};
export const behaviorRules = Object.fromEntries(Object.entries(BY_ID).map(([id, keys]) => [id, keys.map((k) => RULES[k])]));
