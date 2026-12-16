int solve(vector<int>& heights) {
    int n = heights.size();
    vector<int> order(n);
    for (int i = 0; i < n; i++) order[i] = i;
    stable_sort(order.begin(), order.end(), [&](int a, int b) { return heights[a] < heights[b]; });
    vector<int> dp(n, 0);
    int answer = 0;
    for (int i : order) {
        int best = 0;
        for (int j = i - 1; j >= 0 && heights[j] < heights[i]; j--) best = max(best, dp[j]);
        for (int j = i + 1; j < n && heights[j] < heights[i]; j++) best = max(best, dp[j]);
        dp[i] = best + 1;
        answer = max(answer, dp[i]);
    }
    return answer;
}
