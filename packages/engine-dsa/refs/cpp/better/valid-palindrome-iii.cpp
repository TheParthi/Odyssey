static int delVPM(const string& s, int i, int j, vector<vector<int>>& memo) {
    if (i >= j) return 0;
    if (memo[i][j] != -1) return memo[i][j];
    if (s[i] == s[j]) memo[i][j] = delVPM(s, i + 1, j - 1, memo);
    else memo[i][j] = 1 + min(delVPM(s, i + 1, j, memo), delVPM(s, i, j - 1, memo));
    return memo[i][j];
}

bool solve(string s, int k) {
    int n = s.size();
    vector<vector<int>> memo(n, vector<int>(n, -1));
    return delVPM(s, 0, n - 1, memo) <= k;
}
