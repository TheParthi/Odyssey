from typing import Any, List, Optional

def solve(ops: List[Op]) -> List[float]:
    srt = []
    out = []
    for op in ops:
        if op.type == 'add':
            i = 0
            while i < len(srt) and srt[i] < op.value:
                i += 1
            srt.insert(i, op.value)
        else:
            n = len(srt)
            mid = n >> 1
            out.append(float(srt[mid]) if n % 2 == 1 else (srt[mid - 1] + srt[mid]) / 2)
    return out
