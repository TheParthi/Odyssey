int solve(vector<int>& prices, vector<int>& profits) {
    int n = (int)prices.size();
    int best = -1;
    for (int j = 1; j < n - 1; j++) {
        int leftMax = 0, rightMax = 0;
        for (int i = 0; i < j; i++) if (prices[i] < prices[j]) leftMax = max(leftMax, profits[i]);
        for (int k = j + 1; k < n; k++) if (prices[k] > prices[j]) rightMax = max(rightMax, profits[k]);
        if (leftMax > 0 && rightMax > 0) best = max(best, leftMax + profits[j] + rightMax);
    }
    return best;
}
