from collections import deque
from typing import Any, List, Optional

def solve(startWord: str, targetWord: str, wordList: List[str]) -> int:
    unused = set(wordList)
    unused.discard(startWord)
    queue = deque([(startWord, 1)])
    while queue:
        word, steps = queue.popleft()
        if word == targetWord:
            return steps
        for i in range(len(word)):
            for c in 'abcdefghijklmnopqrstuvwxyz':
                nxt = word[:i] + c + word[i + 1:]
                if nxt in unused:
                    unused.remove(nxt)
                    queue.append((nxt, steps + 1))
    return 0
