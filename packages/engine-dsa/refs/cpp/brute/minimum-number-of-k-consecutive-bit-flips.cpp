int solve(vector<int>& nums, int k) {
    vector<int> a = nums;
    int n = a.size(), flips = 0;
    for (int i = 0; i < n; i++) {
        if (a[i] == 0) {
            if (i + k > n) return -1;
            for (int j = i; j < i + k; j++) a[j] = 1 - a[j];
            flips++;
        }
    }
    return flips;
}
