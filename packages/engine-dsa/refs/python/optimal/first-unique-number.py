from typing import List


def solve(nums: List[int], ops: List["Op"]) -> List[int]:
    count = {}
    q = []
    head = 0

    def add(v):
        c = count.get(v, 0)
        count[v] = c + 1
        if c == 0:
            q.append(v)

    for x in nums:
        add(x)
    out = []
    for o in ops:
        if o.op == "show":
            while head < len(q) and count[q[head]] > 1:
                head += 1
            out.append(q[head] if head < len(q) else -1)
        else:
            add(o.a1)
    return out
