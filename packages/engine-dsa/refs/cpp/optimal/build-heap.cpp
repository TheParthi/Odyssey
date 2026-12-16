vector<int> solve(vector<int>& nums) {
    vector<int> a = nums;
    int n = a.size();
    for (int s = n / 2 - 1; s >= 0; s--) {
        int i = s;
        while (true) {
            int l = 2 * i + 1, r = 2 * i + 2, m = i;
            if (l < n && a[l] < a[m]) m = l;
            if (r < n && a[r] < a[m]) m = r;
            if (m == i) break;
            swap(a[m], a[i]);
            i = m;
        }
    }
    return a;
}
