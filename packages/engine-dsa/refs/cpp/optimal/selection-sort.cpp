vector<int> solve(vector<int>& nums) {
    vector<int> a = nums;
    int n = a.size();
    for (int i = 0; i < n - 1; i++) {
        int m = i;
        for (int k = i + 1; k < n; k++) {
            if (a[k] < a[m]) m = k;
        }
        swap(a[i], a[m]);
    }
    return a;
}
