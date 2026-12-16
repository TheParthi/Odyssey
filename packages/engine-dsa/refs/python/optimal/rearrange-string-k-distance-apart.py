import heapq
from collections import deque


def solve(s: str, k: int) -> str:
    cnt = [0] * 26
    for ch in s:
        cnt[ord(ch) - 97] += 1
    heap = [(-cnt[i], i) for i in range(26) if cnt[i] > 0]
    heapq.heapify(heap)
    wait = deque()
    out = []
    while heap:
        _, x = heapq.heappop(heap)
        out.append(chr(97 + x))
        cnt[x] -= 1
        wait.append(x)
        if len(wait) >= k:
            back = wait.popleft()
            if cnt[back] > 0:
                heapq.heappush(heap, (-cnt[back], back))
    res = ''.join(out)
    return res if len(res) == len(s) else ''
