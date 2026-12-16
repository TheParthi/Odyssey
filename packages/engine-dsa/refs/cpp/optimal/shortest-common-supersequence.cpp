string solve(string& str1, string& str2) {
    int m = str1.size(), n = str2.size();
    vector<vector<int>> dp(m + 1, vector<int>(n + 1));
    for (int i = 0; i <= m; i++) dp[i][0] = i;
    for (int j = 0; j <= n; j++) dp[0][j] = j;
    for (int i = 1; i <= m; i++) {
        for (int j = 1; j <= n; j++) {
            if (str1[i - 1] == str2[j - 1]) dp[i][j] = dp[i - 1][j - 1] + 1;
            else dp[i][j] = 1 + min(dp[i - 1][j], dp[i][j - 1]);
        }
    }
    int i = m, j = n;
    string out;
    while (i > 0 && j > 0) {
        if (str1[i - 1] == str2[j - 1]) {
            out += str1[i - 1];
            i--;
            j--;
        } else if (dp[i - 1][j] <= dp[i][j - 1]) {
            out += str1[i - 1];
            i--;
        } else {
            out += str2[j - 1];
            j--;
        }
    }
    reverse(out.begin(), out.end());
    return str1.substr(0, i) + str2.substr(0, j) + out;
}
