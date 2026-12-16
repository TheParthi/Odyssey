static int midOps(const string& a, const string& b, vector<vector<int>>& memo, int i, int j) {
    if (i == 0 || j == 0) return i + j;
    if (memo[i][j] != -1) return memo[i][j];
    if (a[i - 1] == b[j - 1]) return memo[i][j] = midOps(a, b, memo, i - 1, j - 1);
    return memo[i][j] = 1 + min(midOps(a, b, memo, i - 1, j), midOps(a, b, memo, i, j - 1));
}

int solve(string& str1, string& str2) {
    vector<vector<int>> memo(str1.size() + 1, vector<int>(str2.size() + 1, -1));
    return midOps(str1, str2, memo, str1.size(), str2.size());
}
