"""Check the color contrast of style.css in both themes (WCAG 2.1 AA).

Text needs 4.5:1 against every background it appears on. Indicators that
aren't text (the progress bar, outlines, the edges of form fields) need 3:1.
"""

import os
import re

import pytest

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
with open(os.path.join(ROOT, "app", "style.css"), encoding="utf-8") as file:
    CSS = file.read()

# Text color, and the backgrounds it is shown on
TEXT = {
    "ink": ["bg", "surface", "surface-2", "code-bg", "code-inline", "accent-soft", "gold-soft", "ok-soft", "bad-soft", "current-line", "changed", "work-bg", "side-bg"],
    "muted": ["bg", "surface", "surface-2", "code-bg", "code-inline", "accent-soft", "gold-soft", "changed", "bad-soft", "work-bg", "side-bg"],
    "accent": ["bg", "surface", "surface-2", "code-bg", "code-inline", "accent-soft", "work-bg", "side-bg"],
    "accent-ink": ["accent", "ok", "bad", "blue-run"],   # filled buttons
    "shown": ["surface", "gold-soft"],
    "ok": ["surface", "code-bg", "ok-soft", "work-bg", "side-bg"],
    "bad": ["bg", "surface", "code-bg", "bad-soft", "work-bg", "side-bg"],
    "danger-ink": ["bad"],
    "tok-kw": ["code-bg", "surface-2", "surface", "current-line", "accent-soft", "bad-soft", "work-bg"],
    "tok-fn": ["code-bg", "surface-2", "surface", "current-line", "accent-soft", "bad-soft", "work-bg"],
    "tok-str": ["code-bg", "surface-2", "surface", "current-line", "accent-soft", "bad-soft", "work-bg"],
    "tok-num": ["code-bg", "surface-2", "surface", "current-line", "accent-soft", "bad-soft", "work-bg"],
    "tok-com": ["code-bg", "surface-2", "surface", "current-line", "accent-soft", "bad-soft", "work-bg"],
    "term-ink": ["term-bg"],
    "blue-run": ["surface", "surface-2"],        # the labs
    "typed": ["code-bg", "work-bg"],             # what the student types for input(), in the IDE's shell
}
# Indicators that aren't text
OTHER = {
    "accent": ["surface-2"],          # progress bar, solved part
    "gold-strong": ["surface-2", "surface", "gold-soft", "code-bg", "work-bg"],   # progress bar, outlines, the current line
    "line-strong": ["surface", "code-bg", "surface-2", "work-bg", "side-bg"],     # form fields
    "ok": ["surface"],                # edge of the success message
    "blue-run": ["surface"],          # difficulty: the blue square
}


def tokens(block):
    return {m.group(1): m.group(2) for m in re.finditer(r"--([\w-]+):\s*(#[0-9A-Fa-f]{6})", block)}


LIGHT = tokens(CSS[CSS.index(":root {"):CSS.index("@media (prefers-color-scheme: dark)")])
DARK = dict(LIGHT, **tokens(CSS[CSS.index(':root[data-theme="dark"]'):]))


def luminance(color):
    channels = [int(color[i:i + 2], 16) / 255 for i in (1, 3, 5)]
    r, g, b = [c / 12.92 if c <= 0.03928 else ((c + 0.055) / 1.055) ** 2.4 for c in channels]
    return 0.2126 * r + 0.7152 * g + 0.0722 * b


def ratio(a, b):
    high, low = sorted([luminance(a), luminance(b)], reverse=True)
    return (high + 0.05) / (low + 0.05)


CASES = [
    (theme, fg, bg, need)
    for theme in ("light", "dark")
    for pairs, need in ((TEXT, 4.5), (OTHER, 3.0))
    for fg, bgs in pairs.items()
    for bg in bgs
]


@pytest.mark.parametrize("theme, fg, bg, need", CASES, ids=[f"{t}:{f}/{b}" for t, f, b, _ in CASES])
def test_contrast(theme, fg, bg, need):
    colors = LIGHT if theme == "light" else DARK
    value = ratio(colors[fg], colors[bg])
    assert value >= need, f"{fg} on {bg} is {value:.2f}:1, needs {need}:1"
