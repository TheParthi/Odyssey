static void comb2Go(const vector<int>& a, int start, int left, vector<int>& picked, vector<vector<int>>& out) {
    if (left == 0) { out.push_back(picked); return; }
    for (int i = start; i < (int)a.size(); i++) {
        if (i > start && a[i] == a[i - 1]) continue;
        if (a[i] > left) break;
        picked.push_back(a[i]);
        comb2Go(a, i + 1, left - a[i], picked, out);
        picked.pop_back();
    }
}

vector<vector<int>> solve(vector<int>& candidates, int target) {
    vector<int> a = candidates;
    sort(a.begin(), a.end());
    vector<vector<int>> out;
    vector<int> picked;
    comb2Go(a, 0, target, picked, out);
    return out;
}
