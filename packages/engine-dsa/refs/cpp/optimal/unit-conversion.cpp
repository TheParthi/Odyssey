static long long powModUC(long long b, long long e, long long M) {
    long long r = 1;
    b %= M;
    while (e > 0) {
        if (e & 1) r = r * b % M;
        b = b * b % M;
        e >>= 1;
    }
    return r;
}

vector<int> solve(vector<vector<int>>& conversions, vector<vector<int>>& queries) {
    const long long M = 1000000007LL;
    int n = conversions.size() + 1;
    vector<vector<array<long long, 3>>> adj(n);
    for (auto& c : conversions) {
        adj[c[0]].push_back({(long long)c[1], (long long)c[2], 1});
        adj[c[1]].push_back({(long long)c[0], 1, (long long)c[2]});
    }
    vector<long long> num(n, 0), den(n, 0);
    num[0] = den[0] = 1;
    vector<int> queue = {0};
    for (size_t h = 0; h < queue.size(); h++) {
        int u = queue[h];
        for (auto& e : adj[u]) {
            int v = (int)e[0];
            if (num[v] == 0) {
                num[v] = num[u] * e[1] % M;
                den[v] = den[u] * e[2] % M;
                queue.push_back(v);
            }
        }
    }
    vector<int> ans;
    for (auto& q : queries) {
        int a = q[0], b = q[1];
        ans.push_back((int)(num[b] * den[a] % M * powModUC(den[b] * num[a] % M, M - 2, M) % M));
    }
    return ans;
}
