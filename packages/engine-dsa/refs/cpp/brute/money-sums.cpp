void pickCoins(int i, int total, int n, const vector<int>& coins, set<int>& sums) {
    if (i == n) {
        if (total > 0) sums.insert(total);
        return;
    }
    pickCoins(i + 1, total + coins[i], n, coins, sums);
    pickCoins(i + 1, total, n, coins, sums);
}

vector<int> solve(int n, vector<int>& coins) {
    set<int> sums;
    pickCoins(0, 0, n, coins, sums);
    return vector<int>(sums.begin(), sums.end());
}
