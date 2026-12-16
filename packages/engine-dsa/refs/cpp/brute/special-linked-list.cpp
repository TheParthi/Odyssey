vector<int> solve(vector<int>& values, int val) {
    vector<int> small;
    vector<int> big;
    for (int v : values) {
        if (v < val) small.push_back(v);
        else big.push_back(v);
    }
    vector<int> order = small;
    for (int v : big) order.push_back(v);
    return order;
}
