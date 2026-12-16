static long long powMod(long long x, long long e, long long M) {
    long long acc = 1;
    x %= M;
    while (e > 0) {
        if (e & 1) acc = acc * x % M;
        x = x * x % M;
        e >>= 1;
    }
    return acc;
}

vector<int> solve(vector<vector<int>>& conversions, vector<vector<int>>& queries) {
    const long long M = 1000000007LL;
    int n = conversions.size() + 1;
    vector<vector<array<long long, 3>>> adj(n);
    for (auto& c : conversions) {
        adj[c[0]].push_back({(long long)c[1], (long long)c[2], 1LL});
        adj[c[1]].push_back({(long long)c[0], 1LL, (long long)c[2]});
    }
    vector<int> answer;
    for (auto& qr : queries) {
        vector<long long> num(n, 0), den(n, 0);
        int a = qr[0];
        num[a] = den[a] = 1;
        vector<int> queue = {a};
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
        int b = qr[1];
        answer.push_back((int)(num[b] * powMod(den[b], M - 2, M) % M));
    }
    return answer;
}
