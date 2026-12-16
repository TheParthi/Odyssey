bool solve(vector<vector<int>>& matrix, int target) {
    for (auto& row : matrix) {
        int lo = 0, hi = (int)row.size() - 1;
        while (lo <= hi) {
            int mid = (lo + hi) / 2;
            if (row[mid] == target) return true;
            if (row[mid] < target) lo = mid + 1;
            else hi = mid - 1;
        }
    }
    return false;
}
