vector<int> solve(vector<vector<int>>& customers) {
    int n = customers.size();
    vector<int> order(n);
    for (int i = 0; i < n; i++) order[i] = i;
    sort(order.begin(), order.end(), [&](int a, int b) { return customers[a][0] != customers[b][0] ? customers[a][0] < customers[b][0] : a < b; });
    vector<int> until, room(n, 0);
    for (int g : order) {
        size_t r = 0;
        while (r < until.size() && until[r] >= customers[g][0]) r++;
        if (r == until.size()) until.push_back(0);
        until[r] = customers[g][1];
        room[g] = r + 1;
    }
    vector<int> out{(int)until.size()};
    out.insert(out.end(), room.begin(), room.end());
    return out;
}
