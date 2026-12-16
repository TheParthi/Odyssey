int bestPages(size_t i, int money, const vector<int>& prices, const vector<int>& pages) {
    if (i == prices.size()) return 0;
    int result = bestPages(i + 1, money, prices, pages);
    if (prices[i] <= money) result = max(result, pages[i] + bestPages(i + 1, money - prices[i], prices, pages));
    return result;
}

int solve(int x, vector<int>& prices, vector<int>& pages) {
    return bestPages(0, x, prices, pages);
}
