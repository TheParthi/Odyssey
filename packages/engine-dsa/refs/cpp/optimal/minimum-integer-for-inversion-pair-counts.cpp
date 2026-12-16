static long long prefixCount(vector<long long>& tree, int upto) {
    long long s = 0;
    for (int i = upto; i > 0; i -= i & -i) s += tree[i];
    return s;
}

static long long countPairs(vector<int>& nums, vector<int>& sorted, long long x) {
    vector<long long> tree(sorted.size() + 1, 0);
    long long pairs = 0;
    for (int v : nums) {
        int r = int(lower_bound(sorted.begin(), sorted.end(), v) - sorted.begin()) + 1;
        long long lim = v + x;
        int am = int(upper_bound(sorted.begin(), sorted.end(), lim, [](long long a, int b) { return a < b; }) - sorted.begin());
        pairs += prefixCount(tree, am) - prefixCount(tree, r);
        for (int t = r; t < (int)tree.size(); t += t & -t) tree[t]++;
    }
    return pairs;
}

int solve(vector<int>& nums, int k) {
    vector<int> sorted = nums;
    sort(sorted.begin(), sorted.end());
    sorted.erase(unique(sorted.begin(), sorted.end()), sorted.end());
    long long lo = 1, hi = (long long)sorted.back() - sorted[0], answer = -1;
    while (lo <= hi) {
        long long mid = (lo + hi) / 2;
        if (countPairs(nums, sorted, mid) >= k) { answer = mid; hi = mid - 1; }
        else lo = mid + 1;
    }
    return (int)answer;
}
