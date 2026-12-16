string solve(string s) {
    long long value = 0;
    for (char c : s) value = value * 8 + (c - '0');
    string out;
    while (value > 0) {
        out = string(1, char('0' + (int)(value % 2))) + out;
        value = value / 2;
    }
    while (out.size() < 3 * s.size()) out = "0" + out;
    return out;
}
