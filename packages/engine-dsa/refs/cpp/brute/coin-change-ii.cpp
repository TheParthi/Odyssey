static long long dpF(const vector<int>& coins, int i, int rem) {
    if (i == 0) return (rem % coins[0] == 0 ? 1 : 0);
    long long r = dpF(coins, i - 1, rem);
    if (coins[i] <= rem) r += dpF(coins, i, rem - coins[i]);
    return r;
}

int solve(vector<int>& coins, int amount) {
    return (int)dpF(coins, (int)coins.size() - 1, amount);
}
