import json


def solve(literal: str) -> str:
    printed = json.loads('"' + literal + '"')
    return printed
