int solve(vector<int>& a, vector<int>& b, int k) {
    vector<int> all = a;
    all.insert(all.end(), b.begin(), b.end());
    sort(all.begin(), all.end());
    return all[k - 1];
}
