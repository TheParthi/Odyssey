int solve(vector<int>& prices) {
    int minPrice = prices[0], best = 0;
    for (int i = 1; i < (int)prices.size(); i++) {
        best = max(best, prices[i] - minPrice);
        minPrice = min(minPrice, prices[i]);
    }
    return best;
}
