from typing import List


def solve(values: List[int]) -> List[List[int]]:
    n = len(values)
    nxt = [(i + 1) % n for i in range(n)]
    head = 0
    slow = fast = head
    while nxt[fast] != head and nxt[nxt[fast]] != head:
        slow = nxt[slow]
        fast = nxt[nxt[fast]]
    if nxt[nxt[fast]] == head:
        fast = nxt[fast]
    second = nxt[slow]
    nxt[fast] = second
    nxt[slow] = head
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
