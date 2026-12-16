vector<int> solve(vector<vector<int>>& customers) {
    int c = customers.size();
    vector<int> order(c);
    for (int i = 0; i < c; i++) order[i] = i;
    sort(order.begin(), order.end(), [&](int a, int b) {
        return customers[a][0] != customers[b][0] ? customers[a][0] < customers[b][0] : a < b;
    });
    priority_queue<pair<int, int>, vector<pair<int, int>>, greater<pair<int, int>>> busy;
    priority_queue<int, vector<int>, greater<int>> freeRooms;
    vector<int> out(c + 1, 0);
    int rooms = 0;
    for (int g : order) {
        while (!busy.empty() && busy.top().first < customers[g][0]) { freeRooms.push(busy.top().second); busy.pop(); }
        int room;
        if (!freeRooms.empty()) { room = freeRooms.top(); freeRooms.pop(); }
        else room = ++rooms;
        out[g + 1] = room;
        busy.push({customers[g][1], room});
    }
    out[0] = rooms;
    return out;
}
