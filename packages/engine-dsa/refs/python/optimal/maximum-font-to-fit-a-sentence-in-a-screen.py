import math
from typing import List


def solve(text: str, w: int, h: int, fonts: List[int]) -> int:
    def get_width(font_size, ch):
        r = int(math.fmod(ord(ch) - 97, 3))
        return (font_size * (1 + r) + 1) // 2

    def fits(f):
        if f + 2 > h:
            return False
        width = 0
        for ch in text:
            width += get_width(f, ch)
            if width > w:
                return False
        return True

    lo, hi = 0, len(fonts) - 1
    best = -1
    while lo <= hi:
        mid = (lo + hi) // 2
        if fits(fonts[mid]):
            best = fonts[mid]
            lo = mid + 1
        else:
            hi = mid - 1
    return best
