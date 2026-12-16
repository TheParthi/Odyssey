bool solve(vector<int>& hand, int groupSize) {
    if (hand.size() % groupSize != 0) return false;
    vector<int> rest(hand);
    sort(rest.begin(), rest.end());
    while (!rest.empty()) {
        int start = rest[0];
        for (long long v = start; v < (long long)start + groupSize; v++) {
            auto it = find(rest.begin(), rest.end(), (int)v);
            if (it == rest.end()) return false;
            rest.erase(it);
        }
    }
    return true;
}
