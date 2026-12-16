import heapq
from typing import List, Optional


def solve(ops: List["Op"]) -> List[Optional[int]]:
    st = []
    heap = []
    gone = set()
    count = 0
    out = []
    for o in ops:
        if o.op == "push":
            st.append((o.a1, count))
            heapq.heappush(heap, (-o.a1, -count))
            count += 1
            out.append(None)
        elif o.op in ("pop", "top"):
            while st[-1][1] in gone:
                gone.discard(st.pop()[1])
            x, i = st[-1]
            if o.op == "pop":
                st.pop()
                gone.add(i)
            out.append(x)
        else:
            while -heap[0][1] in gone:
                gone.discard(-heapq.heappop(heap)[1])
            x, i = -heap[0][0], -heap[0][1]
            if o.op == "popMax":
                heapq.heappop(heap)
                gone.add(i)
            out.append(x)
    return out
