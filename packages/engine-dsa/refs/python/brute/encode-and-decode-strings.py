from typing import Any, List, Optional


class Codec:
    def encode(self, items):
        out = []
        for item in items:
            for ch in item:
                out.append(str(ord(ch)).zfill(3))
            out.append('|')
        return ''.join(out)

    def decode(self, text):
        parts = []
        for piece in text.split('|')[:-1]:
            word = []
            for k in range(0, len(piece), 3):
                word.append(chr(int(piece[k:k + 3])))
            parts.append(''.join(word))
        return parts


def solve(strs: List[str]) -> List[str]:
    codec = Codec()
    encoded = codec.encode(strs)
    return codec.decode(encoded)
