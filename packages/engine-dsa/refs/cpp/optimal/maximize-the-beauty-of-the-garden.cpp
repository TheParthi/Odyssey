int solve(vector<int>& flowers) {
    unordered_map<int, int> first;
    int pos = 0, best = INT_MIN;
    for (int v : flowers) {
        auto it = first.find(v);
        if (it != first.end()) best = max(best, 2 * v + pos - it->second);
        else first[v] = pos + max(v, 0);
        pos += max(v, 0);
    }
    return best;
}
