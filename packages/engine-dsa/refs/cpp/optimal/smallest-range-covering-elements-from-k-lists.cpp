vector<int> solve(vector<vector<int>>& lists) {
    priority_queue<array<int, 3>, vector<array<int, 3>>, greater<array<int, 3>>> heap;
    int hi = INT_MIN;
    for (int r = 0; r < (int)lists.size(); r++) { heap.push({lists[r][0], r, 0}); hi = max(hi, lists[r][0]); }
    int ba = 0, bb = 0; bool has = false;
    while (true) {
        auto [lo, r, i] = heap.top(); heap.pop();
        if (!has || hi - lo < bb - ba) { ba = lo; bb = hi; has = true; }
        if (i + 1 == (int)lists[r].size()) break;
        heap.push({lists[r][i + 1], r, i + 1});
        hi = max(hi, lists[r][i + 1]);
    }
    return {ba, bb};
}
