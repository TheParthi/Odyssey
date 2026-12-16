static const int COIN_INF = 1000000000;

static int coinF(const vector<int>& coins, int i, int rem) {
    if (i == 0) return rem % coins[0] == 0 ? rem / coins[0] : COIN_INF;
    int best = coinF(coins, i - 1, rem);
    if (coins[i] <= rem) best = min(best, 1 + coinF(coins, i, rem - coins[i]));
    return best;
}

int solve(vector<int>& coins, int amount) {
    int out = coinF(coins, (int)coins.size() - 1, amount);
    return out >= COIN_INF ? -1 : out;
}
