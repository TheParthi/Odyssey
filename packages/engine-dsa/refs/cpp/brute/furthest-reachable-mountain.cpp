int solve(vector<int>& heights, int drinks, int ropes) {
    int best = 0, n = heights.size();
    for (int j = 1; j < n; j++) {
        vector<int> climbs;
        for (int t = 1; t <= j; t++) if (heights[t] > heights[t - 1]) climbs.push_back(heights[t] - heights[t - 1]);
        sort(climbs.rbegin(), climbs.rend());
        long long cost = 0;
        for (int t = ropes; t < (int)climbs.size(); t++) cost += climbs[t];
        if (cost > drinks) break;
        best = j;
    }
    return best;
}
