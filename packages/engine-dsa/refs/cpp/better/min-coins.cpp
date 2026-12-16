static const int COIN_INF = 1000000000;

static int coinF(const vector<int>& coins, vector<vector<int>>& memo, int i, int rem) {
    if (i == 0) return rem % coins[0] == 0 ? rem / coins[0] : COIN_INF;
    if (memo[i][rem] != -1) return memo[i][rem];
    int best = coinF(coins, memo, i - 1, rem);
    if (coins[i] <= rem) best = min(best, 1 + coinF(coins, memo, i, rem - coins[i]));
    return memo[i][rem] = best;
}

int solve(vector<int>& coins, int amount) {
    vector<vector<int>> memo(coins.size(), vector<int>(amount + 1, -1));
    int out = coinF(coins, memo, (int)coins.size() - 1, amount);
    return out >= COIN_INF ? -1 : out;
}
