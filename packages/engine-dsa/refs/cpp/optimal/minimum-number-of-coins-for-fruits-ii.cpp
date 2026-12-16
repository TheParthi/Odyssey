int solve(vector<int>& prices) {
    int n = prices.size(), head = 0;
    vector<long long> f(n, 0);
    vector<int> dq;
    for (int i = n - 1; i >= 0; i--) {
        while (head < (int)dq.size() && dq[head] > 2 * i + 2) head++;
        f[i] = 2 * i + 2 >= n ? prices[i] : prices[i] + f[dq[head]];
        while ((int)dq.size() > head && f[dq.back()] >= f[i]) dq.pop_back();
        dq.push_back(i);
    }
    return (int)f[0];
}
