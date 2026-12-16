from collections import deque
from typing import List


def solve(sentence1: List[str], sentence2: List[str], similarPairs: List[List[str]]) -> bool:
    if len(sentence1) != len(sentence2):
        return False
    adj = {}
    for x, y in similarPairs:
        adj.setdefault(x, []).append(y)
        adj.setdefault(y, []).append(x)
    for i in range(len(sentence1)):
        seen = {sentence1[i]}
        queue = deque([sentence1[i]])
        while queue and sentence2[i] not in seen:
            w = queue.popleft()
            for y in adj.get(w, []):
                if y not in seen:
                    seen.add(y)
                    queue.append(y)
        if sentence2[i] not in seen:
            return False
    return True
