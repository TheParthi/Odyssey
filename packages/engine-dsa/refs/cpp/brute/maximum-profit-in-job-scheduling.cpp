static long long bestJSB(vector<int>& s, vector<int>& e, vector<int>& p, vector<int>& order, int pos) {
    int m = order.size();
    if (pos == m) return 0;
    int job = order[pos];
    long long skip = bestJSB(s, e, p, order, pos + 1);
    int next = pos + 1;
    while (next < m && s[order[next]] < e[job]) next++;
    long long take = p[job] + bestJSB(s, e, p, order, next);
    return max(skip, take);
}

int solve(vector<int>& startTime, vector<int>& endTime, vector<int>& profit) {
    int m = startTime.size();
    vector<int> order(m);
    for (int i = 0; i < m; i++) order[i] = i;
    stable_sort(order.begin(), order.end(), [&](int a, int b) { return startTime[a] < startTime[b]; });
    return (int)bestJSB(startTime, endTime, profit, order, 0);
}
