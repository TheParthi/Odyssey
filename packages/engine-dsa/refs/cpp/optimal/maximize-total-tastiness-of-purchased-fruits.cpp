int solve(vector<int>& price, vector<int>& tastiness, int maxAmount, int maxCoupons) {
    vector<vector<int>> dp(maxAmount + 1, vector<int>(maxCoupons + 1, 0));
    for (size_t i = 0; i < price.size(); i++) {
        int half = price[i] / 2;
        for (int j = maxAmount; j >= half; j--) {
            for (int k = maxCoupons; k >= 0; k--) {
                if (j >= price[i]) dp[j][k] = max(dp[j][k], dp[j - price[i]][k] + tastiness[i]);
                if (k > 0) dp[j][k] = max(dp[j][k], dp[j - half][k - 1] + tastiness[i]);
            }
        }
    }
    return dp[maxAmount][maxCoupons];
}
