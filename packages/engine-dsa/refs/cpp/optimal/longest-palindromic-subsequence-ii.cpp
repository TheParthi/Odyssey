int solve(string s) {
    int n = s.size();
    if (n == 0) return 0;
    string letters;
    for (char ch : s) if (letters.find(ch) == string::npos) letters += ch;
    int none = letters.size();
    vector<vector<vector<int>>> dp(n + 1, vector<vector<int>>(n + 1, vector<int>(none + 1, 0)));
    for (int i = n - 1; i >= 0; i--)
        for (int j = i + 1; j < n; j++) {
            int code = letters.find(s[i]);
            for (int c = 0; c <= none; c++) {
                if (s[i] == s[j] && code != c) dp[i][j][c] = 2 + dp[i + 1][j - 1][code];
                else dp[i][j][c] = max(dp[i + 1][j][c], dp[i][j - 1][c]);
            }
        }
    return dp[0][n - 1][none];
}
