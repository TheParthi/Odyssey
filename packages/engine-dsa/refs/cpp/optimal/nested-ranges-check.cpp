vector<vector<int>> solve(vector<vector<int>>& ranges) {
    int n = ranges.size();
    vector<int> order(n);
    for (int i = 0; i < n; i++) order[i] = i;
    sort(order.begin(), order.end(), [&](int a, int b) {
        if (ranges[a][0] != ranges[b][0]) return ranges[a][0] < ranges[b][0];
        return ranges[a][1] > ranges[b][1];
    });
    vector<int> contains(n, 0), inside(n, 0);
    int maxEnd = 0;
    for (int i : order) {
        if (ranges[i][1] <= maxEnd) inside[i] = 1;
        maxEnd = max(maxEnd, ranges[i][1]);
    }
    int minEnd = 1000000001;
    for (int k = n - 1; k >= 0; k--) {
        int i = order[k];
        if (ranges[i][1] >= minEnd) contains[i] = 1;
        minEnd = min(minEnd, ranges[i][1]);
    }
    return {contains, inside};
}
