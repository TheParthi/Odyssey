vector<int> solve(vector<int>& prices) {
    vector<int> span(prices.size());
    for (int i = 0; i < (int)prices.size(); i++) {
        int days = 1, j = i - 1;
        while (j >= 0 && prices[j] <= prices[i]) { days++; j--; }
        span[i] = days;
    }
    return span;
}
