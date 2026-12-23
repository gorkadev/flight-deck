import { cleanup } from "@testing-library/react"
import { afterEach } from "vitest"

HTMLElement.prototype.showPopover = function () {}
HTMLElement.prototype.hidePopover = function () {}
HTMLCanvasElement.prototype.getContext = () => null
Element.prototype.getAnimations = () => []
Element.prototype.scrollIntoView = function () {}
Element.prototype.checkVisibility = () => true
Element.prototype.getClientRects = () => [] as unknown as DOMRectList
document.elementFromPoint = () => null
document.elementsFromPoint = () => []
globalThis.ResizeObserver ??= class {
  observe() {}
  unobserve() {}
  disconnect() {}
}
window.matchMedia = (query) =>
  ({
    matches: false,
    media: query,
    addEventListener() {},
    removeEventListener() {},
  }) as unknown as MediaQueryList

afterEach(cleanup)
