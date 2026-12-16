vector<int> solve(vector<int>& windows, vector<int>& queries) {
    vector<int> order = windows;
    for (int q : queries) {
        auto it = find(order.begin(), order.end(), q);
        order.erase(it);
        order.insert(order.begin(), q);
    }
    return order;
}
