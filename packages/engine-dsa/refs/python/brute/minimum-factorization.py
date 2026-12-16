def solve(num: int) -> int:
    if num < 10:
        return num

    def smallest(rest: int):
        if rest == 1:
            return ''
        best = None
        for d in range(2, 10):
            if rest % d != 0:
                continue
            tail = smallest(rest // d)
            if tail is None:
                continue
            cand = str(d) + tail
            if best is None or len(cand) < len(best) or (len(cand) == len(best) and cand < best):
                best = cand
        return best

    s = smallest(num)
    if s is None:
        return 0
    x = int(s)
    return 0 if x > 2147483647 else x
