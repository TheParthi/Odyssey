int solve(vector<int>& sticks) {
    vector<long long> rest(sticks.begin(), sticks.end());
    long long cost = 0;
    while (rest.size() > 1) {
        sort(rest.begin(), rest.end());
        long long joined = rest[0] + rest[1];
        cost += joined;
        rest.erase(rest.begin());
        rest[0] = joined;
    }
    return (int)cost;
}
