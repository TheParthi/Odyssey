int solve(vector<long long>& nums) {
    vector<long long> a(nums);
    int n = a.size();
    for (int i = 0; i < n; i++) {
        while (a[i] >= 1 && a[i] <= n && a[a[i] - 1] != a[i]) {
            int j = (int)a[i] - 1;
            swap(a[i], a[j]);
        }
    }
    for (int i = 0; i < n; i++) if (a[i] != i + 1) return i + 1;
    return n + 1;
}
