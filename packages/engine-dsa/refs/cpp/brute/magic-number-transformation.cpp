int solve(int n) {
    string s = to_string(n);
    int len = s.size();
    int best = n;
    for (int mask = 0; mask < (1 << len); mask++) {
        long long value = 0;
        for (int i = 0; i < len; i++) {
            int digit = s[i] - '0';
            int d = ((mask >> i) & 1) == 1 ? 9 - digit : digit;
            value = value * 10 + d;
        }
        int first = s[0] - '0';
        int lead = (mask & 1) == 1 ? 9 - first : first;
        if (lead != 0 && value < best) best = (int) value;
    }
    return best;
}
