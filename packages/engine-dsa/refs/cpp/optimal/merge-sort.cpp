static void mergeSortRange(vector<int>& a, vector<int>& buf, int lo, int hi) {
    if (hi - lo <= 1) return;
    int mid = (lo + hi) / 2;
    mergeSortRange(a, buf, lo, mid);
    mergeSortRange(a, buf, mid, hi);
    int i = lo, j = mid;
    for (int k = lo; k < hi; k++) {
        buf[k] = (j >= hi || (i < mid && a[i] <= a[j])) ? a[i++] : a[j++];
    }
    for (int k = lo; k < hi; k++) a[k] = buf[k];
}

vector<int> solve(vector<int>& nums) {
    vector<int> a = nums, buf(nums.size());
    mergeSortRange(a, buf, 0, a.size());
    return a;
}
