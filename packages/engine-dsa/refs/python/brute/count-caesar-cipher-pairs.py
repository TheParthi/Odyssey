from typing import List


def solve(words: List[str]) -> int:
    count = 0
    for i in range(len(words)):
        for j in range(i + 1, len(words)):
            shift = (ord(words[j][0]) - ord(words[i][0])) % 26
            same = True
            for p in range(1, len(words[i])):
                if (ord(words[j][p]) - ord(words[i][p])) % 26 != shift:
                    same = False
            if same:
                count += 1
    return count
