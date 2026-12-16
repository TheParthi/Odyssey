from typing import List


def solve(synonyms: List[List[str]], text: str) -> List[str]:
    seen = {text}
    queue = [text]
    head = 0
    while head < len(queue):
        words = queue[head].split(' ')
        head += 1
        for i in range(len(words)):
            for x, y in synonyms:
                other = y if words[i] == x else x if words[i] == y else ''
                if other == '':
                    continue
                nxt = ' '.join(words[:i] + [other] + words[i + 1:])
                if nxt not in seen:
                    seen.add(nxt)
                    queue.append(nxt)
    return sorted(seen)
