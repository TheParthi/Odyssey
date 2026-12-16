from typing import Any, List, Optional

def solve(values: List[int]) -> List[List[int]]:
    n = len(values)
    nxt = [(i + 1) % n for i in range(n)]
    head = 0
    count = 1
    p = nxt[head]
    while p != head:
        count += 1
        p = nxt[p]
    size = (count + 1) // 2
    end = head
    for _ in range(1, size):
        end = nxt[end]
    second = nxt[end]
    last = second
    while nxt[last] != head:
        last = nxt[last]
    nxt[end] = head
    nxt[last] = second
    first = [values[head]]
    p = nxt[head]
    while p != head:
        first.append(values[p])
        p = nxt[p]
    rest = [values[second]]
    p = nxt[second]
    while p != second:
        rest.append(values[p])
        p = nxt[p]
    return [first, rest]
