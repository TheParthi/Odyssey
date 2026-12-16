from typing import List


def solve(dictionary: List[str], sentence: str) -> str:
    words = sentence.split(' ')
    trie = [{}]
    end = [False]
    for r in dictionary:
        node = 0
        for ch in r:
            if ch not in trie[node]:
                trie[node][ch] = len(trie)
                trie.append({})
                end.append(False)
            node = trie[node][ch]
        end[node] = True
    for i, w in enumerate(words):
        node = 0
        for k, ch in enumerate(w):
            nx = trie[node].get(ch)
            if nx is None:
                break
            node = nx
            if end[node]:
                words[i] = w[:k + 1]
                break
    return ' '.join(words)
