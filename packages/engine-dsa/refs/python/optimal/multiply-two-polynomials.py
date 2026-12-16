import cmath
import math
from typing import List


def _fft(a, sign):
    n = len(a)
    if n == 1:
        return a
    ev = _fft(a[0::2], sign)
    od = _fft(a[1::2], sign)
    out = [0j] * n
    for k in range(n // 2):
        t = cmath.exp(complex(0, sign * 2 * math.pi * k / n)) * od[k]
        out[k] = ev[k] + t
        out[k + n // 2] = ev[k] - t
    return out


def solve(poly1: List[int], poly2: List[int]) -> List[int]:
    length = len(poly1) + len(poly2) - 1
    size = 1
    while size < length:
        size *= 2
    fa = _fft([complex(x) for x in poly1] + [0j] * (size - len(poly1)), -1)
    fb = _fft([complex(x) for x in poly2] + [0j] * (size - len(poly2)), -1)
    fc = _fft([x * y for x, y in zip(fa, fb)], 1)
    return [int(round(fc[i].real / size)) for i in range(length)]
