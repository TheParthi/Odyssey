vector<int> solve(int n, vector<int>& fetches) {
    int size = n + fetches.size() + 1;
    vector<int> vals(1, 0);
    for (int i = 1; i <= n; i++) vals.push_back(i);
    vector<int> tree(size + 1, 0);
    vector<int> out;
    for (int k : fetches) {
        int lo = 1, hi = vals.size() - 1;
        while (lo < hi) {
            int mid = (lo + hi) >> 1, removed = 0;
            for (int j = mid; j > 0; j -= j & -j) removed += tree[j];
            if (mid - removed >= k) hi = mid; else lo = mid + 1;
        }
        int value = vals[lo];
        for (int j = lo; j <= size; j += j & -j) tree[j]++;
        vals.push_back(value);
        out.push_back(value);
    }
    return out;
}
