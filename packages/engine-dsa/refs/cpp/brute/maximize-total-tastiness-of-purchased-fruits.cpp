static int pickFruit(vector<int>& price, vector<int>& tastiness, int i, int money, int coupons) {
    if (i == (int)price.size()) return 0;
    int best = pickFruit(price, tastiness, i + 1, money, coupons);
    if (price[i] <= money) best = max(best, tastiness[i] + pickFruit(price, tastiness, i + 1, money - price[i], coupons));
    int half = price[i] / 2;
    if (coupons > 0 && half <= money) best = max(best, tastiness[i] + pickFruit(price, tastiness, i + 1, money - half, coupons - 1));
    return best;
}

int solve(vector<int>& price, vector<int>& tastiness, int maxAmount, int maxCoupons) {
    return pickFruit(price, tastiness, 0, maxAmount, maxCoupons);
}
