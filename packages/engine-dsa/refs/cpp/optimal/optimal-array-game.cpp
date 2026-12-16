int solve(vector<int>& arr) {
    int n = arr.size();
    vector<long long> dp(arr.begin(), arr.end());
    for (int len = 2; len <= n; len++)
        for (int i = 0; i + len - 1 < n; i++) {
            int j = i + len - 1;
            dp[i] = max(arr[i] - dp[i + 1], arr[j] - dp[i]);
        }
    return (int)dp[0];
}
