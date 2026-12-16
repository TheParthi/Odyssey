static long long bestJSM(vector<int>& s, vector<int>& e, vector<int>& p, vector<int>& order, int pos, vector<long long>& memo) {
    int m = order.size();
    if (pos == m) return 0;
    if (memo[pos] != -1) return memo[pos];
    int job = order[pos];
    int next = pos + 1;
    while (next < m && s[order[next]] < e[job]) next++;
    return memo[pos] = max(bestJSM(s, e, p, order, pos + 1, memo), p[job] + bestJSM(s, e, p, order, next, memo));
}

int solve(vector<int>& startTime, vector<int>& endTime, vector<int>& profit) {
    int m = startTime.size();
    vector<int> order(m);
    for (int i = 0; i < m; i++) order[i] = i;
    stable_sort(order.begin(), order.end(), [&](int a, int b) { return startTime[a] < startTime[b]; });
    vector<long long> memo(m, -1);
    return (int)bestJSM(startTime, endTime, profit, order, 0, memo);
}
