from typing import List


def solve(ip: str, n: int) -> List[str]:
    x = 0
    for p in ip.split('.'):
        x = x * 256 + int(p)
    left = n
    out = []
    while left > 0:
        step = (1 << 32) if x == 0 else (x & -x)
        while step > left:
            step //= 2
        out.append('%d.%d.%d.%d/%d' % ((x >> 24) & 255, (x >> 16) & 255, (x >> 8) & 255, x & 255, 32 - (step.bit_length() - 1)))
        x += step
        left -= step
    return out
