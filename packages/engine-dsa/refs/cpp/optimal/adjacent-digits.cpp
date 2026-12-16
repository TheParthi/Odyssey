static long long countNoAdj(long long x) {
    if (x <= 0) return x + 1;
    string s = to_string(x);
    int L = s.size();
    vector<long long> pw(L + 1, 1);
    for (int k = 1; k <= L; k++) pw[k] = pw[k - 1] * 9;
    long long count = 1;
    for (int k = 1; k < L; k++) count += pw[k];
    int prev = -1;
    bool ok = true;
    for (int i = 0; i < L; i++) {
        int d = s[i] - '0';
        int lo = i == 0 ? 1 : 0;
        int choices = max(0, d - lo);
        if (prev >= lo && prev < d) choices--;
        count += choices * pw[L - 1 - i];
        if (d == prev) { ok = false; break; }
        prev = d;
    }
    if (ok) count++;
    return count;
}

int solve(int a, int b) {
    return (int)(countNoAdj(b) - countNoAdj((long long)a - 1));
}
