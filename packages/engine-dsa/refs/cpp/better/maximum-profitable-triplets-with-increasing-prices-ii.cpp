int solve(vector<int>& prices, vector<int>& profits) {
    int n = (int)prices.size();
    int answer = -1;
    for (int j = 0; j < n; j++) {
        int left = 0, right = 0;
        for (int i = 0; i < j; i++) if (prices[i] < prices[j]) left = max(left, profits[i]);
        for (int k = j + 1; k < n; k++) if (prices[k] > prices[j]) right = max(right, profits[k]);
        if (left > 0 && right > 0) answer = max(answer, left + profits[j] + right);
    }
    return answer;
}
