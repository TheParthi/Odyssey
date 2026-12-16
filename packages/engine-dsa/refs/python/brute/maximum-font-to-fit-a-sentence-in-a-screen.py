from typing import List


def solve(text: str, w: int, h: int, fonts: List[int]) -> int:
    def get_width(font_size: int, ch: str) -> int:
        factor = 1 + (ord(ch) - 97) % 3
        return -(-font_size * factor // 2)

    def get_height(font_size: int) -> int:
        return font_size + 2

    for f in reversed(fonts):
        height = get_height(f)
        width = 0
        for ch in text:
            width += get_width(f, ch)
        if height <= h and width <= w:
            return f
    return -1
