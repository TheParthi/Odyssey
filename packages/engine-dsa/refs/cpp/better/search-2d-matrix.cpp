bool solve(vector<vector<int>>& mat, int target) {
    int m = mat[0].size();
    for (auto& row : mat) {
        if (target < row[0] || target > row[m - 1]) continue;
        int lo = 0, hi = m - 1;
        while (lo <= hi) {
            int mid = (lo + hi) / 2;
            if (row[mid] == target) return true;
            if (row[mid] < target) lo = mid + 1;
            else hi = mid - 1;
        }
        return false;
    }
    return false;
}
