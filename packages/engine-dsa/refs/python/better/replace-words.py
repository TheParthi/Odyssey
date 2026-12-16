from typing import Any, List, Optional

def solve(dictionary: List[str], sentence: str) -> str:
    roots = set(dictionary)
    words = sentence.split(' ')
    for i in range(len(words)):
        for length in range(1, len(words[i]) + 1):
            prefix = words[i][:length]
            if prefix in roots:
                words[i] = prefix
                break
    return ' '.join(words)
