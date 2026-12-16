vector<int> solve(vector<int>& values) {
    unordered_map<int, int> idx;
    vector<int> out;
    for (int v : values) {
        auto it = idx.find(v);
        if (it == idx.end()) { idx[v] = out.size(); out.push_back(1); }
        else out[it->second]++;
    }
    return out;
}
