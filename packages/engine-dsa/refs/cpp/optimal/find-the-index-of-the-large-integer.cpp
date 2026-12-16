static int compareSub(const vector<int>& arr, int l, int r, int x, int y) {
    long long left = 0, right = 0;
    for (int k = l; k <= r; k++) left += arr[k];
    for (int k = x; k <= y; k++) right += arr[k];
    return left > right ? 1 : (left < right ? -1 : 0);
}

int solve(vector<int>& arr) {
    int lo = 0, hi = (int)arr.size() - 1;
    while (lo < hi) {
        int half = (hi - lo + 1) / 2;
        int cmp = compareSub(arr, lo, lo + half - 1, hi - half + 1, hi);
        if (cmp == 0) return lo + half;
        if (cmp > 0) hi = lo + half - 1; else lo = hi - half + 1;
    }
    return lo;
}
