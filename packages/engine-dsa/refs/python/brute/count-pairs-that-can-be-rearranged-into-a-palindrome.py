from typing import List


def solve(words: List[str]) -> int:
    count = 0
    for i in range(len(words)):
        for j in range(i + 1, len(words)):
            freq = [0] * 26
            for ch in words[i] + words[j]:
                freq[ord(ch) - 97] += 1
            odd = sum(1 for f in freq if f % 2 == 1)
            if odd <= 1:
                count += 1
    return count
