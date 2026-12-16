vector<int> solve(int n, vector<Op>& ops) {
    vector<int> taken, out;
    for (auto& o : ops) {
        if (o.op == "leave") {
            taken.erase(find(taken.begin(), taken.end(), o.a1));
            continue;
        }
        if (taken.empty()) { taken.push_back(0); out.push_back(0); continue; }
        int best = 0, bestDist = taken[0], at = 0;
        for (int i = 1; i < (int)taken.size(); i++) {
            int gap = (taken[i] - taken[i - 1]) / 2;
            if (gap > bestDist) { best = taken[i - 1] + gap; bestDist = gap; at = i; }
        }
        if (n - 1 - taken.back() > bestDist) { best = n - 1; at = taken.size(); }
        taken.insert(taken.begin() + at, best);
        out.push_back(best);
    }
    return out;
}
