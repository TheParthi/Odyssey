int solve(vector<int>& boxes, vector<int>& warehouse) {
    int n = warehouse.size();
    vector<int> reach, small = boxes;
    sort(small.begin(), small.end());
    for (int i = 0; i < n; i++) {
        int fromLeft = warehouse[i];
        for (int k = 0; k < i; k++) fromLeft = min(fromLeft, warehouse[k]);
        int fromRight = warehouse[i];
        for (int k = i + 1; k < n; k++) fromRight = min(fromRight, warehouse[k]);
        reach.push_back(max(fromLeft, fromRight));
    }
    sort(reach.rbegin(), reach.rend());
    for (int c = min((int)small.size(), n); c > 0; c--) {
        bool ok = true;
        for (int k = 0; k < c; k++) if (small[c - 1 - k] > reach[k]) ok = false;
        if (ok) return c;
    }
    return 0;
}
