# Odyssey's hidden scenario harness: reads the script (JSON) from standard input, calls your
# simulate(), and prints each output line marked, so your own printing never mixes with what is judged.
import json
import sys

import simulation


def _out(line):
    sys.stdout.write(line + "\n")


def main():
    # The script comes as the first argument when given, else on standard input.
    script = json.loads(sys.argv[1] if len(sys.argv) > 1 else sys.stdin.read())
    try:
        out = simulation.simulate(script)
    except Exception as e:  # any exception the learner raises is a refusal
        _out("@@odyssey:refused " + json.dumps(str(e) if str(e) else type(e).__name__))
        sys.stdout.flush()
        return
    lines = ["@@odyssey:out " + json.dumps(str(x)) for x in (out or [])]
    _out("\n".join(lines + ["@@odyssey:end"]))
    sys.stdout.flush()


main()
