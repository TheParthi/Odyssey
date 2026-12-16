bool solve(vector<vector<int>>& mat, int target) {
    int n = mat.size(), m = mat[0].size();
    int lo = 0, hi = n * m - 1;
    while (lo <= hi) {
        int mid = lo + (hi - lo) / 2;
        int value = mat[mid / m][mid % m];
        if (value == target) return true;
        if (value < target) lo = mid + 1;
        else hi = mid - 1;
    }
    return false;
}
