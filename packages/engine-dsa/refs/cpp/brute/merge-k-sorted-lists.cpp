vector<int> solve(vector<vector<int>>& lists) {
    vector<int> all;
    for (auto& l : lists) all.insert(all.end(), l.begin(), l.end());
    sort(all.begin(), all.end());
    return all;
}
