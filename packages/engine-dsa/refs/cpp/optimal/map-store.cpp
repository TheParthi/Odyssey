vector<vector<int>> solve(vector<int>& roll, vector<int>& marks) {
    map<int, int> store;
    for (size_t i = 0; i < roll.size(); i++) store[roll[i]] = marks[i];
    vector<vector<int>> out;
    for (auto& kv : store) out.push_back({kv.first, kv.second});
    return out;
}
