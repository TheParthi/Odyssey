static int pickFruitMemo(vector<int>& price, vector<int>& tastiness, vector<vector<vector<int>>>& memo, int i, int money, int coupons) {
    if (i == (int)price.size()) return 0;
    if (memo[i][money][coupons] != -1) return memo[i][money][coupons];
    int best = pickFruitMemo(price, tastiness, memo, i + 1, money, coupons);
    if (price[i] <= money) best = max(best, tastiness[i] + pickFruitMemo(price, tastiness, memo, i + 1, money - price[i], coupons));
    int half = price[i] / 2;
    if (coupons > 0 && half <= money) best = max(best, tastiness[i] + pickFruitMemo(price, tastiness, memo, i + 1, money - half, coupons - 1));
    memo[i][money][coupons] = best;
    return best;
}

int solve(vector<int>& price, vector<int>& tastiness, int maxAmount, int maxCoupons) {
    vector<vector<vector<int>>> memo(price.size(), vector<vector<int>>(maxAmount + 1, vector<int>(maxCoupons + 1, -1)));
    return pickFruitMemo(price, tastiness, memo, 0, maxAmount, maxCoupons);
}
