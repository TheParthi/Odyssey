from typing import List


def solve(lo: int, hi: int) -> List[int]:
    out = []
    shortest, longest = len(str(lo)), len(str(hi))
    for length in range(shortest, longest + 1):
        half = (length + 1) // 2
        h = int(str(lo)[:half]) if length == shortest else 10 ** (half - 1)
        while h < 10 ** half:
            s = str(h)
            p = int(s + s[:length - half][::-1])
            if p > hi:
                break
            if p >= lo:
                out.append(p)
            h += 1
    return out
