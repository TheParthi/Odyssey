int solve(string& start, string& target) {
    int n = target.size();
    vector<int> prev(n + 1);
    for (int j = 0; j <= n; j++) prev[j] = j;
    for (int i = 1; i <= (int)start.size(); i++) {
        vector<int> cur(n + 1);
        cur[0] = i;
        for (int j = 1; j <= n; j++) {
            if (start[i - 1] == target[j - 1]) cur[j] = prev[j - 1];
            else cur[j] = 1 + min({cur[j - 1], prev[j], prev[j - 1]});
        }
        prev = cur;
    }
    return prev[n];
}
