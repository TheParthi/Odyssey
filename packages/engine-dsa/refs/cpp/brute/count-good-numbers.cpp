int solve(int n) {
    const int MOD = 1000000007;
    long long limit = 1;
    for (int i = 0; i < n; i++) limit *= 10;
    long long count = 0;
    for (long long x = 0; x < limit; x++) {
        string s = to_string(x);
        if ((int)s.size() < n) s = string(n - s.size(), '0') + s;
        bool ok = true;
        for (int i = 0; i < (int)s.size() && ok; i++) ok = string(i % 2 == 0 ? "02468" : "2357").find(s[i]) != string::npos;
        if (ok) count++;
    }
    return (int)(count % MOD);
}
