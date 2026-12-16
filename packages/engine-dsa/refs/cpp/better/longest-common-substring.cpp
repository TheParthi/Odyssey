static int lcsRun(const string& a, const string& b, vector<vector<int>>& memo, int i, int j) {
    if (i == 0 || j == 0 || a[i - 1] != b[j - 1]) return 0;
    if (memo[i][j] != -1) return memo[i][j];
    return memo[i][j] = 1 + lcsRun(a, b, memo, i - 1, j - 1);
}

int solve(string& str1, string& str2) {
    vector<vector<int>> memo(str1.size() + 1, vector<int>(str2.size() + 1, -1));
    int best = 0;
    for (int i = 1; i <= (int)str1.size(); i++)
        for (int j = 1; j <= (int)str2.size(); j++) best = max(best, lcsRun(str1, str2, memo, i, j));
    return best;
}
