int solve(vector<int>& arr, int k) {
    int n = arr.size();
    vector<int> dp(n + 1, 0);
    for (int i = n - 1; i >= 0; i--) {
        int big = 0;
        for (int j = i; j < min(n, i + k); j++) {
            big = max(big, arr[j]);
            dp[i] = max(dp[i], big * (j - i + 1) + dp[j + 1]);
        }
    }
    return dp[0];
}
