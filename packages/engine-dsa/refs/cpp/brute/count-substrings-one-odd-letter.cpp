int solve(string& s) {
    int count = 0, n = s.size();
    for (int i = 0; i < n; i++) {
        int mask = 0;
        for (int j = i; j < n; j++) {
            mask ^= 1 << (s[j] - 97);
            if ((mask & (mask - 1)) == 0) count++;
        }
    }
    return count;
}
