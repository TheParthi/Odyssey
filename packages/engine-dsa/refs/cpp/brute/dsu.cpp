vector<bool> solve(int n, vector<Op>& ops) {
    vector<int> label(n);
    iota(label.begin(), label.end(), 0);
    vector<bool> out;
    for (auto& op : ops) {
        int la = label[op.a1], lb = label[op.a2];
        if (op.op == "same") out.push_back(la == lb);
        else if (la != lb)
            for (int x = 0; x < n; x++) if (label[x] == lb) label[x] = la;
    }
    return out;
}
