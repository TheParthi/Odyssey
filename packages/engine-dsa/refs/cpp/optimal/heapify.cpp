vector<int> solve(vector<int>& nums, int ind, int val) {
    vector<int> a = nums;
    int n = a.size();
    a[ind] = val;
    int i = ind;
    while (i > 0 && a[(i - 1) / 2] > a[i]) {
        int p = (i - 1) / 2;
        swap(a[p], a[i]);
        i = p;
    }
    while (true) {
        int l = 2 * i + 1, r = 2 * i + 2, m = i;
        if (l < n && a[l] < a[m]) m = l;
        if (r < n && a[r] < a[m]) m = r;
        if (m == i) break;
        swap(a[m], a[i]);
        i = m;
    }
    return a;
}
