vector<int> solve(vector<int>& nums, int K) {
    vector<int> a = nums;
    sort(a.begin(), a.end());
    int m = ((int)a.size() - K + 1) / 2;
    vector<int> out;
    for (int p = m - 1; p <= m - 1 + K; p++) {
        if (out.empty() || out.back() != a[p]) out.push_back(a[p]);
    }
    return out;
}
