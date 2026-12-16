string solve(string& s, string& t) {
    int n = s.size();
    int ones = 0;
    for (char c : t) {
        if (c == '1') ones++;
    }
    int sv = 0;
    for (char c : s) sv = sv * 2 + (c - '0');
    int best = 0;
    for (int mask = 0; mask < (1 << n); mask++) {
        int bits = 0, left = mask;
        while (left > 0) {
            bits += left & 1;
            left >>= 1;
        }
        if (bits == ones) best = max(best, sv ^ mask);
    }
    string out(n, '0');
    for (int i = 0; i < n; i++) {
        if ((best >> (n - 1 - i)) & 1) out[i] = '1';
    }
    return out;
}
