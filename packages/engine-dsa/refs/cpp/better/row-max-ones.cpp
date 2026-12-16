int solve(vector<vector<int>>& mat) {
    int bestRow = -1, bestCount = 0;
    for (int i = 0; i < (int)mat.size(); i++) {
        int m = mat[i].size(), lo = 0, hi = m;
        while (lo < hi) {
            int mid = (lo + hi) / 2;
            if (mat[i][mid] == 1) hi = mid;
            else lo = mid + 1;
        }
        if (m - lo > bestCount) {
            bestCount = m - lo;
            bestRow = i;
        }
    }
    return bestRow;
}
