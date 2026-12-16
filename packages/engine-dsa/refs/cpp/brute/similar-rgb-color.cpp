string solve(string color) {
    string hex = "0123456789abcdef";
    string out = "#";
    for (int p = 1; p < 7; p += 2) {
        int value = stoi(color.substr(p, 2), nullptr, 16);
        int bestDigit = 0, bestGap = 65536;
        for (int d = 0; d < 16; d++) {
            int gap = (value - d * 17) * (value - d * 17);
            if (gap < bestGap) {
                bestGap = gap;
                bestDigit = d;
            }
        }
        out += hex[bestDigit];
        out += hex[bestDigit];
    }
    return out;
}
