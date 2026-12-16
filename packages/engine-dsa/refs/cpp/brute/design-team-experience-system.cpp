vector<int> solve(int n, vector<Op>& ops) {
    vector<int> team(n + 1);
    vector<long long> xp(n + 1, 0);
    for (int p = 0; p <= n; p++) team[p] = p;
    vector<int> out;
    for (auto& o : ops) {
        if (o.op == "join") {
            int from = team[o.a1], to = team[*o.a2];
            for (int p = 1; p <= n; p++) {
                if (team[p] == from) team[p] = to;
            }
        } else if (o.op == "add") {
            int label = team[o.a1];
            for (int p = 1; p <= n; p++) {
                if (team[p] == label) xp[p] += *o.a2;
            }
        } else {
            out.push_back((int)xp[o.a1]);
        }
    }
    return out;
}
