from typing import Any, List, Optional

def solve(a: List[int], b: List[int], c: List[int]) -> int:
    count = 0
    for x in a:
        for y in b:
            for z in c:
                t = x ^ y ^ z
                bits = 0
                while t > 0:
                    t &= t - 1
                    bits += 1
                if bits % 2 == 0:
                    count += 1
    return count
