int findRoot(vector<int>& parent, int x) {
    while (parent[x] != x) { parent[x] = parent[parent[x]]; x = parent[x]; }
    return x;
}

vector<bool> solve(int n, vector<Op>& ops) {
    vector<int> parent(n), size(n, 1);
    iota(parent.begin(), parent.end(), 0);
    vector<bool> out;
    for (auto& op : ops) {
        int ra = findRoot(parent, op.a1), rb = findRoot(parent, op.a2);
        if (op.op == "same") out.push_back(ra == rb);
        else if (ra != rb) {
            if (size[ra] < size[rb]) swap(ra, rb);
            parent[rb] = ra;
            size[ra] += size[rb];
        }
    }
    return out;
}
