// Whether a key press belongs to a field being typed in, and not to the
// page's shortcuts. A radio or a checkbox takes no text: keys there are the
// page's.
export const isTyping = (target: EventTarget | null) =>
  target instanceof HTMLElement &&
  (target.isContentEditable ||
    target.tagName === "TEXTAREA" ||
    target.tagName === "SELECT" ||
    (target instanceof HTMLInputElement && !["radio", "checkbox"].includes(target.type)));
