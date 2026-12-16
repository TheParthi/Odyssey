int solve(vector<int>& nums) {
    vector<int> a = nums;
    int swaps = 0, lo = 0, hi = 0, n = a.size();
    for (int k = 1; k < n; k++) if (a[k] < a[lo]) lo = k;
    for (int k = lo; k > 0; k--) { swap(a[k], a[k - 1]); swaps++; }
    for (int k = 1; k < n; k++) if (a[k] >= a[hi]) hi = k;
    for (int k = hi; k < n - 1; k++) { swap(a[k], a[k + 1]); swaps++; }
    return swaps;
}
