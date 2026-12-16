int solve(vector<vector<int>>& points) {
    int n = points.size();
    int best = 1;
    for (int i = 0; i < n; i++) {
        for (int j = i + 1; j < n; j++) {
            long long dx = (long long)points[j][0] - points[i][0];
            long long dy = (long long)points[j][1] - points[i][1];
            int count = 0;
            for (int k = 0; k < n; k++) {
                long long cross = dx * ((long long)points[k][1] - points[i][1]) - dy * ((long long)points[k][0] - points[i][0]);
                if (cross == 0) count++;
            }
            best = max(best, count);
        }
    }
    return best;
}
