from typing import Any, List, Optional

def solve(ops: List[Op]) -> List[int]:
    heap, out = [], []
    for op in ops:
        if op.type == 'push':
            heap.append(op.value)
            i = len(heap) - 1
            while i > 0 and heap[(i - 1) // 2] < heap[i]:
                p = (i - 1) // 2
                heap[p], heap[i] = heap[i], heap[p]
                i = p
        elif not heap:
            out.append(-1)
        else:
            out.append(heap[0])
            last = heap.pop()
            if heap:
                heap[0] = last
                i = 0
                n = len(heap)
                while True:
                    l, r = 2 * i + 1, 2 * i + 2
                    m = i
                    if l < n and heap[l] > heap[m]:
                        m = l
                    if r < n and heap[r] > heap[m]:
                        m = r
                    if m == i:
                        break
                    heap[m], heap[i] = heap[i], heap[m]
                    i = m
    return out
