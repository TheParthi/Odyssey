from typing import Any, List, Optional

def solve(a: int, b: int) -> List[int]:
    frm = {a: 0}
    queue = [a]
    head = 0
    while head < len(queue):
        x = queue[head]
        head += 1
        if x == b:
            break
        for y in (x * 2, x * 10 + 1):
            if y <= b and y not in frm:
                frm[y] = x
                queue.append(y)
    if b not in frm:
        return []
    path = [b]
    while path[0] != a:
        path.insert(0, frm[path[0]])
    return path
