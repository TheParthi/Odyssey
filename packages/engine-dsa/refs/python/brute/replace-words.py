from typing import Any, List, Optional

def solve(dictionary: List[str], sentence: str) -> str:
    words = sentence.split(' ')
    for i in range(len(words)):
        root = words[i]
        for r in dictionary:
            if words[i].startswith(r) and len(r) < len(root):
                root = r
        words[i] = root
    return ' '.join(words)
