import math
from typing import List

AREA = {
    'circle': lambda d: math.pi * d[0] * d[0],
    'rectangle': lambda d: d[0] * d[1],
    'square': lambda d: d[0] * d[0],
}


def solve(shapes: List[Shape]) -> str:
    out = []
    total = 0.0
    for s in shapes:
        a = AREA.get(s.kind, AREA['square'])(s.dims)
        total += a
        out.append(f'{s.kind} {a:.2f}')
    out.append(f'total {total:.2f}')
    return '\n'.join(out)
