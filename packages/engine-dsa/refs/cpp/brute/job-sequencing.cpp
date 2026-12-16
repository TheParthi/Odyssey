vector<int> solve(vector<int>& deadline, vector<int>& profit) {
    int n = profit.size(), bestCount = 0, bestProfit = 0;
    for (int mask = 1; mask < (1 << n); mask++) {
        vector<int> ds;
        int sum = 0;
        for (int j = 0; j < n; j++)
            if (mask & (1 << j)) { ds.push_back(deadline[j]); sum += profit[j]; }
        sort(ds.begin(), ds.end());
        bool fits = true;
        for (int k = 0; k < (int)ds.size(); k++) if (ds[k] < k + 1) fits = false;
        if (fits && sum > bestProfit) { bestProfit = sum; bestCount = ds.size(); }
    }
    return {bestCount, bestProfit};
}
