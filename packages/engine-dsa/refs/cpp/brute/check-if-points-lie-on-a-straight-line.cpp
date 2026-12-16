bool solve(vector<vector<int>>& points) {
    int n = points.size();
    for (int i = 0; i < n; i++) {
        for (int j = i + 1; j < n; j++) {
            for (int k = j + 1; k < n; k++) {
                long long cross = (long long)(points[j][0] - points[i][0]) * (points[k][1] - points[i][1]) -
                                  (long long)(points[j][1] - points[i][1]) * (points[k][0] - points[i][0]);
                if (cross != 0) return false;
            }
        }
    }
    return true;
}
