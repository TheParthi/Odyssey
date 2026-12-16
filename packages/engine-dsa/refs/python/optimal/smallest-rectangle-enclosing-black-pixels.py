from typing import List


def solve(image: List[str], x: int, y: int) -> int:
    m, n = len(image), len(image[0])

    def search_cols(lo, hi, want_black):
        while lo < hi:
            mid = (lo + hi) // 2
            black = any(row[mid] == '1' for row in image)
            if black == want_black:
                hi = mid
            else:
                lo = mid + 1
        return lo

    def search_rows(lo, hi, want_black):
        while lo < hi:
            mid = (lo + hi) // 2
            if ('1' in image[mid]) == want_black:
                hi = mid
            else:
                lo = mid + 1
        return lo

    left = search_cols(0, y, True)
    right = search_cols(y + 1, n, False)
    top = search_rows(0, x, True)
    bottom = search_rows(x + 1, m, False)
    return (right - left) * (bottom - top)
