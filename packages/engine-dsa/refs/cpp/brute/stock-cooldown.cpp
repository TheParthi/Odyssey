static int stockBest(const vector<int>& prices, int day, int own) {
    if (day >= (int)prices.size()) return 0;
    int skip = stockBest(prices, day + 1, own);
    if (own == 1) return max(skip, prices[day] + stockBest(prices, day + 2, 0));
    return max(skip, -prices[day] + stockBest(prices, day + 1, 1));
}

int solve(vector<int>& prices) {
    return stockBest(prices, 0, 0);
}
