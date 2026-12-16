vector<int> solve(vector<int>& heroes, vector<int>& monsters, vector<int>& coins) {
    int m = monsters.size();
    vector<int> order(m);
    for (int j = 0; j < m; j++) order[j] = j;
    stable_sort(order.begin(), order.end(), [&](int a, int b) { return monsters[a] < monsters[b]; });
    vector<int> power(m);
    vector<long long> pre(m + 1, 0);
    for (int k = 0; k < m; k++) { power[k] = monsters[order[k]]; pre[k + 1] = pre[k] + coins[order[k]]; }
    vector<int> ans;
    for (int h : heroes) {
        int lo = upper_bound(power.begin(), power.end(), h) - power.begin();
        ans.push_back((int)pre[lo]);
    }
    return ans;
}
