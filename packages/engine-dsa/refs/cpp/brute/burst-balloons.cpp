static int bbBest(const vector<int>& a, int i, int j) {
    if (i > j) return 0;
    int most = 0;
    for (int k = i; k <= j; k++) most = max(most, a[i - 1] * a[k] * a[j + 1] + bbBest(a, i, k - 1) + bbBest(a, k + 1, j));
    return most;
}

int solve(vector<int>& nums) {
    vector<int> a;
    a.push_back(1);
    for (int x : nums) a.push_back(x);
    a.push_back(1);
    return bbBest(a, 1, nums.size());
}
