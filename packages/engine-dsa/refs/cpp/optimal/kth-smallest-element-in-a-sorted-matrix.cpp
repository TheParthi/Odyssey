int solve(vector<vector<int>>& matrix, int k) {
    int n = matrix.size();
    long long lo = matrix[0][0], hi = matrix[n - 1][n - 1];
    while (lo < hi) {
        long long mid = (lo + hi) >> 1;
        int count = 0, col = n - 1;
        for (int r = 0; r < n; r++) {
            while (col >= 0 && matrix[r][col] > mid) col--;
            count += col + 1;
        }
        if (count >= k) hi = mid;
        else lo = mid + 1;
    }
    return (int)lo;
}
