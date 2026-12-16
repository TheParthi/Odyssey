static long long cpsCount(const string& s, vector<vector<long long>>& memo, int i, int j) {
    if (i > j) return 0;
    if (i == j) return 1;
    if (memo[i][j] != -1) return memo[i][j];
    if (s[i] == s[j]) return memo[i][j] = cpsCount(s, memo, i + 1, j) + cpsCount(s, memo, i, j - 1) + 1;
    return memo[i][j] = cpsCount(s, memo, i + 1, j) + cpsCount(s, memo, i, j - 1) - cpsCount(s, memo, i + 1, j - 1);
}

int solve(string& s) {
    int n = s.size();
    vector<vector<long long>> memo(n, vector<long long>(n, -1));
    return (int)cpsCount(s, memo, 0, n - 1);
}
