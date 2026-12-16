from typing import Any, List, Optional

import math


def solve(shapes: List[Shape]) -> str:
    lines = []
    total = 0.0
    for s in shapes:
        if s.kind == 'circle':
            area = math.pi * s.dims[0] * s.dims[0]
        elif s.kind == 'rectangle':
            area = s.dims[0] * s.dims[1]
        else:
            area = s.dims[0] * s.dims[0]
        lines.append(f'{s.kind} {area:.2f}')
        total += area
    lines.append(f'total {total:.2f}')
    return '\n'.join(lines)
