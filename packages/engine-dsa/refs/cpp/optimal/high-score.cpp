int solve(int n, vector<vector<int>>& tunnels) {
    vector<long long> dist(n + 1, 0);
    vector<char> has(n + 1, 0);
    has[1] = 1;
    for (int round = 1; round < n; round++)
        for (auto& t : tunnels)
            if (has[t[0]] && (!has[t[1]] || dist[t[0]] + t[2] > dist[t[1]])) { dist[t[1]] = dist[t[0]] + t[2]; has[t[1]] = 1; }
    vector<char> toEnd(n + 1, 0);
    toEnd[n] = 1;
    for (int round = 1; round < n; round++)
        for (auto& t : tunnels) if (toEnd[t[1]]) toEnd[t[0]] = 1;
    for (auto& t : tunnels)
        if (has[t[0]] && dist[t[0]] + t[2] > (has[t[1]] ? dist[t[1]] : 0) && toEnd[t[1]]) return -1;
    return (int)dist[n];
}
