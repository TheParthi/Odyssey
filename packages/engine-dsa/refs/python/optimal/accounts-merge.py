from typing import Any, List, Optional

def solve(accounts: List[List[str]]) -> List[List[str]]:
    parent = list(range(len(accounts)))

    def find(x):
        while parent[x] != x:
            parent[x] = parent[parent[x]]
            x = parent[x]
        return x

    owner = {}
    for i, acc in enumerate(accounts):
        for email in acc[1:]:
            if email not in owner:
                owner[email] = i
            else:
                parent[find(i)] = find(owner[email])
    groups = {}
    for email, i in owner.items():
        groups.setdefault(find(i), []).append(email)
    out = [[accounts[root][0]] + sorted(emails) for root, emails in groups.items()]
    out.sort(key=lambda a: (a[0], a[1]))
    return out
