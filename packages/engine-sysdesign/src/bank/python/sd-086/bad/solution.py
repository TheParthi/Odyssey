# Planted bug: joint consensus only checks the new configuration's majority.
"""sd-086 Joint consensus: during a membership change a decision needs a majority of the old AND the new configuration."""


def solve(input):
    old, nxt, votes = input["old"], input["next"], input["votes"]
    if len(old) == 0:
        raise ValueError("The old configuration needs at least one server")
    if len(set(votes)) != len(votes):
        raise ValueError("Each server votes at most once")

    def count(cfg):
        return sum(1 for v in votes if v in cfg)

    def majority(cfg):
        return count(cfg) > len(cfg) / 2

    if nxt is None:
        return {"oldVotes": count(old), "newVotes": None, "quorum": majority(old)}
    return {"oldVotes": count(old), "newVotes": count(nxt), "quorum": majority(nxt)}
