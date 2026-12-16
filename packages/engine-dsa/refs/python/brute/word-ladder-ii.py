from typing import Any, List, Optional

def solve(startWord: str, targetWord: str, wordList: List[str]) -> List[List[str]]:
    def one_apart(a, b):
        return sum(1 for i, ch in enumerate(a) if i >= len(b) or ch != b[i]) == 1

    used = {startWord}
    layer = [[startWord]]
    found = []
    while layer and not found:
        next_layer = []
        used_now = []
        for path in layer:
            last = path[-1]
            for other in wordList:
                if other in used or not one_apart(last, other):
                    continue
                longer = path + [other]
                if other == targetWord:
                    found.append(longer)
                next_layer.append(longer)
                used_now.append(other)
        used.update(used_now)
        layer = next_layer
    found.sort(key=lambda p: ' '.join(p))
    return found
