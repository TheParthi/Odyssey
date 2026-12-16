string solve(string s) {
    int value = 0;
    for (char c : s) value = value * 2 + (c - '0');
    if (value == 0) return "0";
    string out;
    while (value > 0) {
        out = string(1, char('0' + value % 8)) + out;
        value = value / 8;
    }
    return out;
}
