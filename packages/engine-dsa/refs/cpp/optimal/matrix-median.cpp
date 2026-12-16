int solve(vector<vector<int>>& matrix) {
    int n = matrix.size(), m = matrix[0].size();
    int half = (n * m) / 2;
    int lo = matrix[0][0], hi = matrix[0][m - 1];
    for (int r = 1; r < n; r++) {
        lo = min(lo, matrix[r][0]);
        hi = max(hi, matrix[r][m - 1]);
    }
    while (lo <= hi) {
        long long s = (long long)lo + hi;
        int mid = (int)(s >= 0 ? s / 2 : -((-s + 1) / 2));
        int count = 0;
        for (int r = 0; r < n; r++) {
            count += upper_bound(matrix[r].begin(), matrix[r].end(), mid) - matrix[r].begin();
        }
        if (count <= half) lo = mid + 1;
        else hi = mid - 1;
    }
    return lo;
}
