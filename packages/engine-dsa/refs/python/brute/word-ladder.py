from typing import Any, List, Optional
from collections import deque

def solve(startWord: str, targetWord: str, wordList: List[str]) -> int:
    def one_apart(a, b):
        return sum(1 for i, ch in enumerate(a) if i >= len(b) or ch != b[i]) == 1

    used = {startWord}
    queue = deque([(startWord, 1)])
    while queue:
        word, steps = queue.popleft()
        if word == targetWord:
            return steps
        for other in wordList:
            if other not in used and one_apart(word, other):
                used.add(other)
                queue.append((other, steps + 1))
    return 0
