int solve(vector<int>& arr) {
    int n = (int) arr.size();
    int d = (arr[n - 1] - arr[0]) / n;
    for (int i = 1; i < n; i++) {
        if (arr[i] != arr[0] + i * d) {
            return arr[0] + i * d;
        }
    }
    return arr[0];
}
