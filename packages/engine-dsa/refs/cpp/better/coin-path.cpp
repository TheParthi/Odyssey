struct CoinPathM {
    static constexpr long long INF = LLONG_MAX / 4;
    vector<int> coins, nxt;
    vector<long long> memo;
    vector<bool> done;
    int maxJump, n;
    long long cheapest(int i) {
        if (i == n - 1) return coins[i];
        if (done[i]) return memo[i];
        long long best = INF;
        for (int j = i + 1; j <= min(n - 1, i + maxJump); j++) {
            if (coins[j] != -1) {
                long long rest = cheapest(j);
                if (rest < best) { best = rest; nxt[i] = j; }
            }
        }
        done[i] = true;
        return memo[i] = best >= INF ? INF : best + coins[i];
    }
};

vector<int> solve(vector<int>& coins, int maxJump) {
    CoinPathM w;
    w.coins = coins; w.maxJump = maxJump; w.n = coins.size();
    w.nxt.assign(w.n, -1); w.memo.assign(w.n, 0); w.done.assign(w.n, false);
    vector<int> path;
    if (w.cheapest(0) >= CoinPathM::INF) return path;
    for (int i = 0; i != -1; i = w.nxt[i]) path.push_back(i + 1);
    return path;
}
