vector<int> solve(int n, vector<Op>& ops) {
    vector<char> gone(n + 1, 0);
    vector<int> out;
    for (auto& o : ops) {
        if (o.op == "leave") {
            gone[o.a1] = 1;
        } else {
            int found = -1;
            for (int y = o.a1; y <= n; y++) {
                if (!gone[y]) {
                    found = y;
                    break;
                }
            }
            out.push_back(found);
        }
    }
    return out;
}
