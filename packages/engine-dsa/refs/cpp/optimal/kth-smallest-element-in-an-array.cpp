int solve(vector<int>& nums, int k) {
    vector<int> a = nums;
    int want = k - 1, lo = 0, hi = (int)a.size() - 1;
    while (lo < hi) {
        int mid = (lo + hi) >> 1;
        swap(a[mid], a[hi]);
        int pivot = a[hi], store = lo;
        for (int j = lo; j < hi; j++) {
            if (a[j] < pivot) { swap(a[store], a[j]); store++; }
        }
        swap(a[store], a[hi]);
        if (store == want) return a[store];
        else if (store < want) lo = store + 1;
        else hi = store - 1;
    }
    return a[lo];
}
