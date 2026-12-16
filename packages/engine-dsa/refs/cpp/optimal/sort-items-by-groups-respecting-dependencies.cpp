vector<int> solve(int n, int m, vector<int>& group, vector<vector<int>>& beforeItems) {
    int G = m + n;
    vector<int> gid(n);
    for (int i = 0; i < n; i++) gid[i] = group[i] == -1 ? m + i : group[i];
    vector<int> itemIn(n, 0), groupIn(G, 0), size(G, 0);
    vector<vector<int>> itemOut(n), groupOut(G), members(G);
    for (int v = 0; v < n; v++) for (int u : beforeItems[v]) {
        if (gid[u] == gid[v]) { itemOut[u].push_back(v); itemIn[v]++; }
        else { groupOut[gid[u]].push_back(gid[v]); groupIn[gid[v]]++; }
    }
    vector<long long> key(G, LLONG_MAX);
    for (int v = 0; v < n; v++) {
        size[gid[v]]++;
        members[gid[v]].push_back(v);
        if (itemIn[v] == 0) key[gid[v]] = min(key[gid[v]], (long long)v);
    }
    priority_queue<pair<long long, int>, vector<pair<long long, int>>, greater<>> readyG;
    for (int x = 0; x < G; x++) if (size[x] > 0 && groupIn[x] == 0) readyG.push({key[x], x});
    vector<int> order;
    while (!readyG.empty()) {
        int g = readyG.top().second; readyG.pop();
        priority_queue<int, vector<int>, greater<int>> ready;
        for (int i : members[g]) if (itemIn[i] == 0) ready.push(i);
        int done = 0;
        while (!ready.empty()) {
            int v = ready.top(); ready.pop();
            order.push_back(v);
            done++;
            for (int w : itemOut[v]) if (--itemIn[w] == 0) ready.push(w);
        }
        if (done < size[g]) return {};
        for (int h : groupOut[g]) if (--groupIn[h] == 0) readyG.push({key[h], h});
    }
    return (int)order.size() == n ? order : vector<int>{};
}
