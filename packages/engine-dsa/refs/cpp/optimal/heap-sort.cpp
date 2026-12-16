static void sinkMax(vector<int>& a, int i, int size) {
    while (true) {
        int l = 2 * i + 1, r = 2 * i + 2, m = i;
        if (l < size && a[l] > a[m]) m = l;
        if (r < size && a[r] > a[m]) m = r;
        if (m == i) return;
        swap(a[m], a[i]);
        i = m;
    }
}

vector<int> solve(vector<int>& nums) {
    vector<int> a = nums;
    int n = a.size();
    for (int s = n / 2 - 1; s >= 0; s--) sinkMax(a, s, n);
    for (int end = n - 1; end > 0; end--) {
        swap(a[0], a[end]);
        sinkMax(a, 0, end);
    }
    return a;
}
