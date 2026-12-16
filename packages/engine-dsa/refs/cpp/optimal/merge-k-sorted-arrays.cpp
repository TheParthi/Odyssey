vector<int> solve(vector<vector<int>>& arr) {
    priority_queue<array<int, 3>, vector<array<int, 3>>, greater<array<int, 3>>> heap;
    for (int r = 0; r < (int)arr.size(); r++) if (!arr[r].empty()) heap.push({arr[r][0], r, 0});
    vector<int> out;
    while (!heap.empty()) {
        auto t = heap.top(); heap.pop();
        out.push_back(t[0]);
        if (t[2] + 1 < (int)arr[t[1]].size()) heap.push({arr[t[1]][t[2] + 1], t[1], t[2] + 1});
    }
    return out;
}
