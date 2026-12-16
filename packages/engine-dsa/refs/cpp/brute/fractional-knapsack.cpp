void tryOrder(const vector<int>& values, const vector<int>& weights, int capacity, vector<int>& order,
              vector<bool>& used, double& best) {
    int n = values.size();
    if ((int)order.size() == n) {
        long long room = capacity;
        double total = 0;
        for (int i : order) {
            long long take = min((long long)weights[i], room);
            total += ((double)values[i] * take) / weights[i];
            room -= take;
        }
        best = max(best, total);
        return;
    }
    for (int i = 0; i < n; i++) {
        if (used[i]) continue;
        used[i] = true;
        order.push_back(i);
        tryOrder(values, weights, capacity, order, used, best);
        order.pop_back();
        used[i] = false;
    }
}

double solve(vector<int>& values, vector<int>& weights, int capacity) {
    double best = 0;
    vector<int> order;
    vector<bool> used(values.size(), false);
    tryOrder(values, weights, capacity, order, used, best);
    return best;
}
