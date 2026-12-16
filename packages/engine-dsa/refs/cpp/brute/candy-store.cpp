int solve(vector<int>& candies, vector<int>& costs) {
    int tags = 0;
    vector<long long> prices;
    for (size_t i = 0; i < candies.size(); i++) {
        vector<long long> kept;
        for (long long c : prices) {
            if (c % costs[i] == 0 && candies[i] % (c / costs[i]) == 0) kept.push_back(c);
        }
        prices = kept;
        if (prices.empty()) {
            tags++;
            for (int d = 1; d <= candies[i]; d++) {
                if (candies[i] % d == 0) prices.push_back((long long) costs[i] * d);
            }
        }
    }
    return tags;
}
