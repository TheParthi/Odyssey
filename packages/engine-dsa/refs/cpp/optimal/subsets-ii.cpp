static void subsets2Go(const vector<int>& a, int start, vector<int>& picked, vector<vector<int>>& out) {
    out.push_back(picked);
    for (int i = start; i < (int)a.size(); i++) {
        if (i > start && a[i] == a[i - 1]) continue;
        picked.push_back(a[i]);
        subsets2Go(a, i + 1, picked, out);
        picked.pop_back();
    }
}

vector<vector<int>> solve(vector<int>& nums) {
    vector<int> a = nums;
    sort(a.begin(), a.end());
    vector<vector<int>> out;
    vector<int> picked;
    subsets2Go(a, 0, picked, out);
    return out;
}
