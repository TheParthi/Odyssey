def solve(a: int, b: int) -> int:
    def cuts(w, h):
        if w == h:
            return 0
        best = w * h
        x = 1
        while 2 * x <= w:
            best = min(best, 1 + cuts(x, h) + cuts(w - x, h))
            x += 1
        y = 1
        while 2 * y <= h:
            best = min(best, 1 + cuts(w, y) + cuts(w, h - y))
            y += 1
        return best

    return cuts(a, b)
