int solve(vector<int>& boxes, vector<int>& warehouse) {
    vector<int> b = boxes;
    sort(b.rbegin(), b.rend());
    int room = 0;
    for (int i = 0; i < (int)b.size() && room < (int)warehouse.size(); i++) if (b[i] <= warehouse[room]) room++;
    return room;
}
