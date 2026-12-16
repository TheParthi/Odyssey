from typing import Any, List, Optional

def solve(s: str) -> List[str]:
    found = []
    for i in range(len(s) - 9):
        piece = s[i:i + 10]
        for j in range(i + 1, len(s) - 9):
            if s[j:j + 10] == piece and piece not in found:
                found.append(piece)
    return found
