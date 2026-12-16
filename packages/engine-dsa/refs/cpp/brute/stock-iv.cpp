static int stockBest(const vector<int>& prices, int day, int own, int left) {
    if (day >= (int)prices.size() || left == 0) return 0;
    int skip = stockBest(prices, day + 1, own, left);
    if (own == 1) return max(skip, prices[day] + stockBest(prices, day + 1, 0, left - 1));
    return max(skip, -prices[day] + stockBest(prices, day + 1, 1, left));
}

int solve(vector<int>& prices, int k) {
    return stockBest(prices, 0, 0, k);
}
