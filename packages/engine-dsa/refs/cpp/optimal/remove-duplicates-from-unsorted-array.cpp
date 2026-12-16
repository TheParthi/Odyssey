vector<int> solve(vector<int>& arr) {
    unordered_set<int> seen;
    vector<int> out;
    for (int x : arr) {
        if (seen.count(x)) continue;
        seen.insert(x);
        out.push_back(x);
    }
    return out;
}
