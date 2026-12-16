"""Odyssey's scenario harness for Python (provided; you do not edit it).

Your program defines

    def simulate(script):  # script: a list of dicts, each with "op" and its fields
        ...                # return a list of output lines (str), one per operation

To refuse an invalid script, raise an exception whose message contains the stated text, for
example raise ValueError("Coin 3 not accepted"), or call refuse("...").
"""


class Refused(Exception):
    """Raised by refuse(): the scenario is refused with this message."""


def refuse(message):
    raise Refused(message)
