from typing import Any, List, Optional

def solve(ip: str, n: int) -> List[str]:
    x = 0
    for p in ip.split('.'):
        x = x * 256 + int(p)
    left = n
    out = []
    while left > 0:
        size = 1
        length = 0
        for length in range(33):
            size = 2 ** (32 - length)
            if x % size == 0 and size <= left:
                break
        out.append(f"{x // 16777216}.{x // 65536 % 256}.{x // 256 % 256}.{x % 256}/{length}")
        x += size
        left -= size
    return out
