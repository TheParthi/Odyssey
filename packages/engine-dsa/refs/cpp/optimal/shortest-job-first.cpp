int solve(vector<int>& bt) {
    vector<int> order = bt;
    sort(order.begin(), order.end());
    long long clock = 0, waited = 0;
    for (int b : order) {
        waited += clock;
        clock += b;
    }
    return (int)(waited / (long long)bt.size());
}
