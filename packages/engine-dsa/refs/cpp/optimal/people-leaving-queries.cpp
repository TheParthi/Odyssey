vector<int> solve(int n, vector<Op>& ops) {
    vector<int> nxt(n + 2);
    for (int i = 0; i < n + 2; i++) nxt[i] = i;
    auto find = [&](int x) {
        int root = x;
        while (nxt[root] != root) root = nxt[root];
        while (nxt[x] != root) { int up = nxt[x]; nxt[x] = root; x = up; }
        return root;
    };
    vector<int> out;
    for (auto& o : ops) {
        if (o.op == "leave") nxt[o.a1] = o.a1 + 1;
        else { int y = find(o.a1); out.push_back(y > n ? -1 : y); }
    }
    return out;
}
