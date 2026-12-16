bool solve(vector<vector<int>>& nodes) {
    unordered_map<int, int> parentOf;
    for (auto& nd : nodes) parentOf[nd[0]] = nd[1];
    if (nodes[0][1] != -1) return false;
    for (size_t i = 1; i < nodes.size(); i++) {
        int want = nodes[i][1];
        int walker = nodes[i - 1][0];
        while (walker != -1 && walker != want) {
            auto it = parentOf.find(walker);
            walker = it == parentOf.end() ? -1 : it->second;
        }
        if (walker == -1) return false;
    }
    return true;
}
