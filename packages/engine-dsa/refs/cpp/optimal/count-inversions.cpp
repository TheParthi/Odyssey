static long long countInv(vector<int>& a, vector<int>& buf, int lo, int hi) {
    if (hi - lo <= 1) return 0;
    int mid = (lo + hi) / 2;
    long long count = countInv(a, buf, lo, mid) + countInv(a, buf, mid, hi);
    int i = lo, j = mid;
    for (int k = lo; k < hi; k++) {
        if (j >= hi || (i < mid && a[i] <= a[j])) buf[k] = a[i++];
        else { count += mid - i; buf[k] = a[j++]; }
    }
    for (int k = lo; k < hi; k++) a[k] = buf[k];
    return count;
}

int solve(vector<int>& nums) {
    vector<int> a = nums, buf(nums.size());
    return (int)countInv(a, buf, 0, a.size());
}
