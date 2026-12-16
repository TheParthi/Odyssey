vector<int> solve(vector<int>& deadline, vector<int>& profit) {
    int n = profit.size();
    vector<int> order(n);
    iota(order.begin(), order.end(), 0);
    stable_sort(order.begin(), order.end(), [&](int a, int b) { return profit[a] > profit[b]; });
    int maxD = *max_element(deadline.begin(), deadline.end());
    vector<int> slot(maxD + 1, -1);
    int count = 0, total = 0;
    for (int j : order) {
        for (int t = deadline[j]; t >= 1; t--) {
            if (slot[t] == -1) {
                slot[t] = j;
                count++;
                total += profit[j];
                break;
            }
        }
    }
    return {count, total};
}
