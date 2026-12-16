from typing import List


def solve(size: int, ops: List[Op]) -> str:
    used = {}
    lines = []
    for o in ops:
        if o.kind == 'free':
            lines.append('ok' if used.pop(o.n, None) is not None else 'invalid')
            continue
        at = 0
        for s in sorted(used):
            if s - at >= o.n:
                break
            at = s + used[s]
        if size - at >= o.n:
            used[at] = o.n
            lines.append(str(at))
        else:
            lines.append('null')
    return '\n'.join(lines)
