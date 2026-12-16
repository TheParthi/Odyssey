int solve(vector<int>& prices) {
    int best = 0, n = prices.size();
    for (int buy = 0; buy < n; buy++)
        for (int sell = buy + 1; sell < n; sell++)
            best = max(best, prices[sell] - prices[buy]);
    return best;
}
