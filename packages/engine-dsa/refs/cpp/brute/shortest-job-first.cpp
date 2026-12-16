void tryOrder(vector<int>& order, vector<int>& left, long long& best) {
    if (left.empty()) {
        long long clock = 0, waited = 0;
        for (int b : order) {
            waited += clock;
            clock += b;
        }
        best = min(best, waited);
        return;
    }
    for (size_t k = 0; k < left.size(); k++) {
        int b = left[k];
        order.push_back(b);
        left.erase(left.begin() + k);
        tryOrder(order, left, best);
        left.insert(left.begin() + k, b);
        order.pop_back();
    }
}

int solve(vector<int>& bt) {
    long long best = LLONG_MAX;
    vector<int> order, left = bt;
    tryOrder(order, left, best);
    return (int)(best / (long long)bt.size());
}
