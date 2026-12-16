int solve(string& str1, string& str2) {
    int n = str2.size();
    vector<int> prev(n + 1);
    for (int j = 0; j <= n; j++) prev[j] = j;
    for (int i = 1; i <= (int)str1.size(); i++) {
        vector<int> cur(n + 1);
        cur[0] = i;
        for (int j = 1; j <= n; j++) {
            if (str1[i - 1] == str2[j - 1]) cur[j] = prev[j - 1];
            else cur[j] = 1 + min(prev[j], cur[j - 1]);
        }
        prev = cur;
    }
    return prev[n];
}
