int solve(vector<int>& arr) {
    vector<int> vals = arr;
    sort(vals.begin(), vals.end());
    vals.erase(unique(vals.begin(), vals.end()), vals.end());
    int size = vals.size();
    vector<long long> tree(size + 1, 0);
    long long answer = 0;
    for (int x : arr) {
        int r = lower_bound(vals.begin(), vals.end(), x) - vals.begin() + 1;
        int k = r - 1;
        long long top = 0;
        while (k > 0) {
            top = max(top, tree[k]);
            k -= k & -k;
        }
        long long here = top + x;
        answer = max(answer, here);
        k = r;
        while (k <= size) {
            tree[k] = max(tree[k], here);
            k += k & -k;
        }
    }
    return (int)answer;
}
