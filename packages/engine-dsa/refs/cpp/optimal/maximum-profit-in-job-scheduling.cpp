int solve(vector<int>& startTime, vector<int>& endTime, vector<int>& profit) {
    int m = startTime.size();
    vector<int> order(m);
    for (int i = 0; i < m; i++) order[i] = i;
    stable_sort(order.begin(), order.end(), [&](int a, int b) { return endTime[a] < endTime[b]; });
    vector<long long> dp(m + 1, 0);
    for (int i = 1; i <= m; i++) {
        int job = order[i - 1], lo = 0, hi = i - 1;
        while (lo < hi) {
            int mid = (lo + hi + 1) / 2;
            if (endTime[order[mid - 1]] <= startTime[job]) lo = mid; else hi = mid - 1;
        }
        dp[i] = max(dp[i - 1], dp[lo] + profit[job]);
    }
    return (int)dp[m];
}
