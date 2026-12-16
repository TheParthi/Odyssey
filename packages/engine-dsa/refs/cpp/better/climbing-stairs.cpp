int ways(int k, vector<int>& memo) {
    if (k <= 1) return 1;
    if (memo[k] != 0) return memo[k];
    return memo[k] = ways(k - 1, memo) + ways(k - 2, memo);
}

int solve(int n) {
    vector<int> memo(n + 1, 0);
    return ways(n, memo);
}
