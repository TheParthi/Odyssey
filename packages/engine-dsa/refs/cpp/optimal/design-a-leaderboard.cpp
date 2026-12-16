vector<optional<int>> solve(vector<Op>& ops) {
    unordered_map<int, int> score;
    multiset<int> sorted;
    vector<optional<int>> out;
    for (auto& o : ops) {
        if (o.op == "add") {
            int old = score.count(o.a1) ? score[o.a1] : 0;
            if (old > 0) { auto it = sorted.find(old); if (it != sorted.end()) sorted.erase(it); }
            score[o.a1] = old + o.a2;
            sorted.insert(old + o.a2);
            out.push_back(nullopt);
        } else if (o.op == "top") {
            int sum = 0, left = o.a1;
            for (auto it = sorted.rbegin(); it != sorted.rend() && left > 0; ++it, --left) sum += *it;
            out.push_back(sum);
        } else {
            auto f = score.find(o.a1);
            if (f != score.end()) {
                auto it = sorted.find(f->second);
                if (it != sorted.end()) sorted.erase(it);
                score.erase(f);
            }
            out.push_back(nullopt);
        }
    }
    return out;
}
