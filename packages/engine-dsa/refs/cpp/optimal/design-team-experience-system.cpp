vector<int> solve(int n, vector<Op>& ops) {
    vector<int> parent(n + 1), size(n + 1, 1);
    vector<long long> bonus(n + 1, 0);
    for (int i = 0; i <= n; i++) parent[i] = i;
    auto root = [&](int x) { while (parent[x] != x) x = parent[x]; return x; };
    vector<int> out;
    for (auto& o : ops) {
        if (o.op == "join") {
            int a = root(o.a1), b = root(*o.a2);
            if (a == b) continue;
            if (size[a] > size[b]) swap(a, b);
            parent[a] = b;
            size[b] += size[a];
            bonus[a] -= bonus[b];
        } else if (o.op == "add") {
            bonus[root(o.a1)] += *o.a2;
        } else {
            int x = o.a1;
            long long total = bonus[x];
            while (parent[x] != x) { x = parent[x]; total += bonus[x]; }
            out.push_back((int)total);
        }
    }
    return out;
}
