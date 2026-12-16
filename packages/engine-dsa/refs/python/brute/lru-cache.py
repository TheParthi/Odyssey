from typing import Any, List, Optional

def solve(cap: int, ops: List[Op]) -> List[Optional[int]]:
    items = []
    out = []
    for op in ops:
        at = next((i for i, e in enumerate(items) if e[0] == op.key), -1)
        if op.name == 'get':
            if at < 0:
                out.append(-1)
                continue
            e = items.pop(at)
            items.append(e)
            out.append(e[1])
        else:
            if at >= 0:
                items.pop(at)
            elif len(items) == cap:
                items.pop(0)
            items.append((op.key, op.value))
            out.append(None)
    return out
