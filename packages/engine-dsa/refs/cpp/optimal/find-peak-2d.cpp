vector<int> solve(vector<vector<int>>& mat) {
    int n = mat.size(), m = mat[0].size();
    int lo = 0, hi = m - 1;
    while (true) {
        int mid = (lo + hi) / 2;
        int row = 0;
        for (int r = 1; r < n; r++) if (mat[r][mid] > mat[row][mid]) row = r;
        int left = mid > 0 ? mat[row][mid - 1] : -1;
        int right = mid < m - 1 ? mat[row][mid + 1] : -1;
        if (mat[row][mid] > left && mat[row][mid] > right) return {row, mid};
        if (left > mat[row][mid]) hi = mid - 1;
        else lo = mid + 1;
    }
}
