from typing import List


def solve(kinds: List[str]) -> str:
    shown = []
    for kind in kinds:
        obj = {"tag": kind}
        if obj["tag"] == "Derived":
            shown.append("Derived show() ran")
        else:
            shown.append("Base show() ran")
    return "\n".join(shown)
