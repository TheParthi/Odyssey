int solve(vector<int>& nums, int k) {
    vector<int> a = nums;
    int lo = 0, hi = a.size() - 1, want = k - 1;
    while (true) {
        int pivot = a[hi], s = lo;
        for (int j = lo; j < hi; j++) {
            if (a[j] > pivot) swap(a[s++], a[j]);
        }
        swap(a[s], a[hi]);
        if (s == want) return a[s];
        if (s < want) lo = s + 1;
        else hi = s - 1;
    }
}
