from typing import Any, List, Optional

def solve(line: str) -> str:
    stream = line + '\n'
    end = stream.index('\n')
    return stream[:end] + '\n'
