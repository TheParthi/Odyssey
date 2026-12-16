static int dsWays(const string& s, const string& t, vector<vector<int>>& memo, int i, int j) {
    if (j == 0) return 1;
    if (i < j) return 0;
    if (memo[i][j] != -1) return memo[i][j];
    if (s[i - 1] == t[j - 1]) return memo[i][j] = (int)(((long long)dsWays(s, t, memo, i - 1, j - 1) + dsWays(s, t, memo, i - 1, j)) % 1000000007LL);
    return memo[i][j] = dsWays(s, t, memo, i - 1, j);
}

int solve(string& s, string& t) {
    vector<vector<int>> memo(s.size() + 1, vector<int>(t.size() + 1, -1));
    return dsWays(s, t, memo, s.size(), t.size());
}
