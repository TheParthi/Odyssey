from functools import lru_cache


def solve(low: int, high: int, k: int) -> int:
    hs = str(high)
    ls = str(low).rjust(len(hs), '0')
    n = len(hs)

    @lru_cache(maxsize=None)
    def go(pos, diff, rem, lo_t, hi_t, started):
        if pos == n:
            return 1 if started and diff == 0 and rem == 0 else 0
        if abs(diff) > n - pos:
            return 0
        frm = int(ls[pos]) if lo_t else 0
        to = int(hs[pos]) if hi_t else 9
        count = 0
        for d in range(frm, to + 1):
            if not started and d == 0:
                count += go(pos + 1, 0, 0, lo_t and d == frm, hi_t and d == to, False)
            else:
                count += go(pos + 1, diff + (1 if d % 2 == 0 else -1), (rem * 10 + d) % k, lo_t and d == frm, hi_t and d == to, True)
        return count

    return go(0, 0, 0, True, True, False)
