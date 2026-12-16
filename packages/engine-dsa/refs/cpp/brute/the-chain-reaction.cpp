int solve(vector<vector<int>>& beacons) {
    vector<vector<int>> b = beacons;
    sort(b.begin(), b.end(), [](const vector<int>& p, const vector<int>& q) { return p[0] < q[0]; });
    int n = b.size(), best = n;
    for (int k = 0; k < n; k++) {
        vector<bool> gone(n, false);
        int lost = k;
        for (int i = n - 1 - k; i >= 0; i--) {
            if (gone[i]) continue;
            for (int j = i - 1; j >= 0; j--)
                if (!gone[j] && b[i][0] - b[j][0] <= b[i][1]) { gone[j] = true; lost++; }
        }
        best = min(best, lost);
    }
    return best;
}
