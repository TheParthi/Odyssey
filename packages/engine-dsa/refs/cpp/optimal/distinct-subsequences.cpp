int solve(string& s, string& t) {
    const int MOD = 1000000007;
    int m = t.size();
    vector<int> ways(m + 1, 0);
    ways[0] = 1;
    for (size_t i = 1; i <= s.size(); i++) {
        for (int j = m; j >= 1; j--) {
            if (s[i - 1] == t[j - 1]) ways[j] = (ways[j] + ways[j - 1]) % MOD;
        }
    }
    return ways[m];
}
