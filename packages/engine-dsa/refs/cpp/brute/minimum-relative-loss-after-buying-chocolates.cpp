vector<int> solve(vector<int>& prices, vector<vector<int>>& queries) {
    vector<int> out;
    for (const vector<int>& query : queries) {
        long long k = query[0];
        int m = query[1];
        vector<long long> loss;
        loss.reserve(prices.size());
        for (int p : prices) {
            loss.push_back(p <= k ? (long long) p : 2 * k - p);
        }
        sort(loss.begin(), loss.end());
        long long total = 0;
        for (int i = 0; i < m; i++) {
            total += loss[i];
        }
        out.push_back((int) total);
    }
    return out;
}
