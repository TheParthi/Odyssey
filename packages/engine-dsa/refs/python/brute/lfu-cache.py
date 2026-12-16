from typing import Any, List, Optional

def solve(cap: int, ops: List[Op]) -> List[Optional[int]]:
    items = []  # [key, value, cnt, last]
    out = []
    time = 0
    for op in ops:
        time += 1
        e = next((x for x in items if x[0] == op.key), None)
        if op.name == 'get':
            if e is None:
                out.append(-1)
                continue
            e[2] += 1
            e[3] = time
            out.append(e[1])
        else:
            if e is not None:
                e[1] = op.value
                e[2] += 1
                e[3] = time
            else:
                if len(items) == cap:
                    v = 0
                    for i in range(1, len(items)):
                        if items[i][2] < items[v][2] or (items[i][2] == items[v][2] and items[i][3] < items[v][3]):
                            v = i
                    items.pop(v)
                items.append([op.key, op.value, 1, time])
            out.append(None)
    return out
