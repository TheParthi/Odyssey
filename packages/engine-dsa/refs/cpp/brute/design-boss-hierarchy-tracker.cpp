vector<int> solve(int n, vector<Op>& ops) {
    vector<int> boss(n + 1, 0);
    vector<int> out;
    for (auto& o : ops) {
        if (o.op == "join") {
            boss[o.a1] = *o.a2;
        } else {
            int c = o.a1, steps = 0;
            while (boss[c] != 0) {
                c = boss[c];
                steps++;
            }
            out.push_back(steps);
        }
    }
    return out;
}
