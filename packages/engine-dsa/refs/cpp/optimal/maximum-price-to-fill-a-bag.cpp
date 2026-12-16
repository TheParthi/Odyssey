double solve(vector<vector<int>>& items, int capacity) {
    vector<int> order(items.size());
    for (int k = 0; k < (int)items.size(); k++) order[k] = k;
    stable_sort(order.begin(), order.end(), [&](int a, int b) {
        return (long long)items[a][0] * items[b][1] > (long long)items[b][0] * items[a][1];
    });
    long long room = capacity;
    double total = 0;
    for (int pos = 0; pos < (int)order.size() && room > 0; pos++) {
        int id = order[pos];
        long long take = min(room, (long long)items[id][1]);
        total += (double)items[id][0] * take / items[id][1];
        room -= take;
    }
    if (room > 0) return -1;
    return total;
}
