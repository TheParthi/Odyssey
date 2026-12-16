static long long dpF(const vector<int>& coins, vector<vector<long long>>& memo, int i, int rem) {
    if (i == 0) return (rem % coins[0] == 0 ? 1 : 0);
    if (memo[i][rem] != -1) return memo[i][rem];
    long long r = dpF(coins, memo, i - 1, rem);
    if (coins[i] <= rem) r += dpF(coins, memo, i, rem - coins[i]);
    return memo[i][rem] = r;
}

int solve(vector<int>& coins, int amount) {
    int cap = amount;
    vector<vector<long long>> memo(coins.size(), vector<long long>(cap + 1, -1));
    return (int)dpF(coins, memo, (int)coins.size() - 1, cap);
}
