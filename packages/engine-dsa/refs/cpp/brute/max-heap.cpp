vector<int> solve(vector<Op>& ops) {
    vector<int> bag, out;
    for (auto& op : ops) {
        if (op.type == "push") {
            bag.push_back(op.value.value_or(0));
        } else if (bag.empty()) {
            out.push_back(-1);
        } else {
            int m = 0;
            for (int k = 1; k < (int)bag.size(); k++) if (bag[k] > bag[m]) m = k;
            out.push_back(bag[m]);
            bag.erase(bag.begin() + m);
        }
    }
    return out;
}
