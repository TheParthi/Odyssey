from typing import Any, List, Optional


def solve(str1: str, str2: str) -> bool:
    if str1 == str2:
        return True
    n = len(str1)
    for i in range(n):
        for j in range(i + 1, n):
            if str1[i] == str1[j] and str2[i] != str2[j]:
                return False
    distinct = 0
    for i in range(len(str2)):
        if str2.index(str2[i]) == i:
            distinct += 1
    return distinct < 26
