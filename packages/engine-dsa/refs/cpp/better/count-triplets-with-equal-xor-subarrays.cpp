int solve(vector<int>& arr) {
    int n = arr.size(), count = 0;
    for (int i = 0; i < n; i++) {
        int x = arr[i];
        for (int k = i + 1; k < n; k++) { x ^= arr[k]; if (x == 0) count += k - i; }
    }
    return count;
}
