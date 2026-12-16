struct CoinPathB {
    vector<int> coins, path, bestPath;
    int maxJump, n;
    long long best = LLONG_MAX;
    void walk(int i, long long cost) {
        path.push_back(i + 1);
        if (i == n - 1 && cost < best) { best = cost; bestPath = path; }
        for (int j = i + 1; j <= min(n - 1, i + maxJump); j++) if (coins[j] != -1) walk(j, cost + coins[j]);
        path.pop_back();
    }
};

vector<int> solve(vector<int>& coins, int maxJump) {
    CoinPathB w;
    w.coins = coins; w.maxJump = maxJump; w.n = coins.size();
    w.walk(0, coins[0]);
    return w.bestPath;
}
