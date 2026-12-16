"""Odyssey's harness for System Design problems in Python (provided; you do not edit it).

Your program defines

    def solve(input):  # input: the problem's JSON as dicts, lists, str, int, float, bool, None
        ...            # return the output built from the same kinds

To refuse an invalid input, raise an exception whose message contains the stated text, for
example raise ValueError("availability must be between 0 and 1"), or call refuse("...").
Infinity is float("inf"), as in the input.
"""


class Refused(Exception):
    """Raised by refuse(): the input is refused with this message."""


def refuse(message):
    raise Refused(message)
