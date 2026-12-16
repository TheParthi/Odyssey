# Odyssey's hidden harness for System Design problems: reads the input (JSON) from standard input,
# calls your solve(), and prints the output marked, so your own printing never mixes with what is judged.
import json
import math
import sys

import solution


def _dump(v):
    # JSON text for the output. JSON has no Infinity: it is written 1e999, which reads back as
    # Infinity. NaN becomes null.
    if v is None:
        return "null"
    if isinstance(v, bool):
        return "true" if v else "false"
    if isinstance(v, int):
        return str(v)
    if isinstance(v, float):
        if math.isnan(v):
            return "null"
        if math.isinf(v):
            return "1e999" if v > 0 else "-1e999"
        return repr(v)
    if isinstance(v, str):
        return json.dumps(v)
    if isinstance(v, dict):
        return "{" + ",".join(json.dumps(str(k)) + ":" + _dump(x) for k, x in v.items()) + "}"
    if isinstance(v, (list, tuple)):
        return "[" + ",".join(_dump(x) for x in v) + "]"
    raise TypeError("solve returned a " + type(v).__name__ + ": return dict, list, str, int, float, bool or None")


def main():
    # The input comes as the first argument when given, else on standard input.
    data = json.loads(sys.argv[1] if len(sys.argv) > 1 else sys.stdin.read())
    try:
        out = _dump(solution.solve(data))
    except Exception as e:
        sys.stdout.write("@@odyssey:refused " + json.dumps(str(e) if str(e) else type(e).__name__) + "\n")
        sys.stdout.flush()
        return
    sys.stdout.write("@@odyssey:out " + out + "\n@@odyssey:end\n")
    sys.stdout.flush()


main()
