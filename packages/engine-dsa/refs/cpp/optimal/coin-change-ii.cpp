int solve(vector<int>& coins, int amount) {
    vector<unsigned long long> dp(amount + 1, 0);
    dp[0] = 1;
    for (int c : coins) {
        for (int a = c; a <= amount; a++) dp[a] += dp[a - c];
    }
    return (int)dp[amount];
}
