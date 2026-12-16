vector<int> solve(vector<vector<int>>& lists) {
    vector<int> merged;
    for (auto& list : lists) {
        vector<int> next;
        next.reserve(merged.size() + list.size());
        size_t i = 0, j = 0;
        while (i < merged.size() || j < list.size()) {
            if (j >= list.size() || (i < merged.size() && merged[i] <= list[j])) next.push_back(merged[i++]);
            else next.push_back(list[j++]);
        }
        merged = next;
    }
    return merged;
}
