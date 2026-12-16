static void quickSortRange(vector<int>& a, int lo, int hi) {
    if (lo >= hi) return;
    int pivot = a[hi];
    int p = lo;
    for (int k = lo; k < hi; k++) {
        if (a[k] < pivot) {
            swap(a[k], a[p]);
            p++;
        }
    }
    swap(a[p], a[hi]);
    quickSortRange(a, lo, p - 1);
    quickSortRange(a, p + 1, hi);
}

vector<int> solve(vector<int>& nums) {
    vector<int> a = nums;
    quickSortRange(a, 0, (int)a.size() - 1);
    return a;
}
