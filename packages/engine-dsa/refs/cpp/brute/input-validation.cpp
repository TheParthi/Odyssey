string solve(string& text) {
    int lo = 0;
    int hi = (int) text.size() - 1;
    while (lo <= hi && text[lo] == ' ') lo++;
    while (hi >= lo && text[hi] == ' ') hi--;
    int i = lo;
    int sign = 1;
    if (i <= hi && (text[i] == '-' || text[i] == '+')) {
        sign = text[i] == '-' ? -1 : 1;
        i++;
    }
    if (i > hi) return "Invalid";
    long long value = 0;
    while (i <= hi) {
        int code = (unsigned char) text[i];
        if (code < 48 || code > 57) return "Invalid";
        // Past 1000 the number is already out of range; capping keeps a long text from overflowing.
        value = min(value * 10 + (code - 48), 1000LL);
        i++;
    }
    value = sign * value;
    if (value < -100 || value > 100) return "Invalid";
    return "Valid";
}
