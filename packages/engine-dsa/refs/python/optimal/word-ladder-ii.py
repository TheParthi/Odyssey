import sys
from collections import deque
from typing import Any, List, Optional

sys.setrecursionlimit(10000)

def solve(startWord: str, targetWord: str, wordList: List[str]) -> List[List[str]]:
    level = {startWord: 1}
    unused = set(wordList)
    unused.discard(startWord)
    queue = deque([startWord])
    letters = 'abcdefghijklmnopqrstuvwxyz'
    while queue:
        word = queue.popleft()
        if word == targetWord:
            break
        for i in range(len(word)):
            for c in letters:
                nxt = word[:i] + c + word[i + 1:]
                if nxt in unused:
                    unused.remove(nxt)
                    level[nxt] = level[word] + 1
                    queue.append(nxt)
    if targetWord not in level:
        return []
    paths = []

    def back(word, path):
        if word == startWord:
            paths.append(path[::-1])
            return
        for i in range(len(word)):
            for c in letters:
                prev = word[:i] + c + word[i + 1:]
                if level.get(prev) == level[word] - 1:
                    path.append(prev)
                    back(prev, path)
                    path.pop()

    back(targetWord, [targetWord])
    paths.sort(key=lambda p: ' '.join(p))
    return paths
