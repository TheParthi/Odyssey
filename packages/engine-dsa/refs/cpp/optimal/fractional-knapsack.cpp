double solve(vector<int>& values, vector<int>& weights, int capacity) {
    int n = values.size();
    vector<int> order(n);
    iota(order.begin(), order.end(), 0);
    stable_sort(order.begin(), order.end(), [&](int a, int b) {
        return (long long)values[a] * weights[b] > (long long)values[b] * weights[a];
    });
    long long room = capacity;
    double total = 0;
    for (int i : order) {
        if (room == 0) break;
        long long take = min<long long>(weights[i], room);
        total += (double)values[i] * take / weights[i];
        room -= take;
    }
    return total;
}
