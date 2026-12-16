int solve(vector<vector<int>>& intervals) {
    int best = 0, n = intervals.size();
    for (int i = 0; i < n; i++) {
        int busy = 0;
        for (int j = 0; j < n; j++) if (intervals[j][0] <= intervals[i][0] && intervals[i][0] < intervals[j][1]) busy++;
        best = max(best, busy);
    }
    return best;
}
