int solve(vector<vector<int>>& boxes) {
    vector<vector<int>> s = boxes;
    sort(s.begin(), s.end(), [](const vector<int>& a, const vector<int>& b) { return a[0] != b[0] ? a[0] < b[0] : a[1] > b[1]; });
    vector<int> tails;
    for (auto& b : s) {
        auto it = lower_bound(tails.begin(), tails.end(), b[1]);
        if (it == tails.end()) tails.push_back(b[1]); else *it = b[1];
    }
    return tails.size();
}
