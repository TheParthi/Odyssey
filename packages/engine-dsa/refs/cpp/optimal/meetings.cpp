int solve(vector<int>& start, vector<int>& end) {
    vector<int> order(start.size());
    iota(order.begin(), order.end(), 0);
    sort(order.begin(), order.end(), [&](int a, int b) { return end[a] != end[b] ? end[a] < end[b] : a < b; });
    int count = 0;
    long long freeAfter = LLONG_MIN;
    for (int i : order)
        if (start[i] > freeAfter) { count++; freeAfter = end[i]; }
    return count;
}
