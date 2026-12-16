static int stockBest(const vector<int>& prices, int fee, int day, int own) {
    if (day >= (int)prices.size()) return 0;
    int skip = stockBest(prices, fee, day + 1, own);
    if (own == 1) return max(skip, prices[day] - fee + stockBest(prices, fee, day + 1, 0));
    return max(skip, -prices[day] + stockBest(prices, fee, day + 1, 1));
}

int solve(vector<int>& prices, int fee) {
    return stockBest(prices, fee, 0, 0);
}
