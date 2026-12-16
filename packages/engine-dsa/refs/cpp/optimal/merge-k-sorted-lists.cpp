vector<int> solve(vector<vector<int>>& lists) {
    priority_queue<array<int, 3>, vector<array<int, 3>>, greater<array<int, 3>>> heap;
    for (int li = 0; li < (int)lists.size(); li++) {
        if (!lists[li].empty()) heap.push({lists[li][0], li, 0});
    }
    vector<int> out;
    while (!heap.empty()) {
        auto [value, li, pos] = heap.top();
        heap.pop();
        out.push_back(value);
        if (pos + 1 < (int)lists[li].size()) heap.push({lists[li][pos + 1], li, pos + 1});
    }
    return out;
}
