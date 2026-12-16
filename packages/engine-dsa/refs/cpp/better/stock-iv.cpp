static int stockBest(const vector<int>& prices, vector<vector<vector<int>>>& memo, int day, int own, int left) {
    if (day >= (int)prices.size() || left == 0) return 0;
    if (memo[day][own][left] != -1) return memo[day][own][left];
    int skip = stockBest(prices, memo, day + 1, own, left);
    int act = own == 1 ? prices[day] + stockBest(prices, memo, day + 1, 0, left - 1) : -prices[day] + stockBest(prices, memo, day + 1, 1, left);
    return memo[day][own][left] = max(skip, act);
}

int solve(vector<int>& prices, int k) {
    vector<vector<vector<int>>> memo(prices.size(), vector<vector<int>>(2, vector<int>(k + 1, -1)));
    return stockBest(prices, memo, 0, 0, k);
}
