vector<optional<int>> solve(vector<Op>& ops) {
    vector<pair<int, int>> st;
    priority_queue<pair<int, int>> heap;
    unordered_set<int> gone;
    int count = 0;
    vector<optional<int>> out;
    for (auto& o : ops) {
        if (o.op == "push") {
            st.push_back({o.a1, count});
            heap.push({o.a1, count});
            count++;
            out.push_back(nullopt);
        } else if (o.op == "pop" || o.op == "top") {
            while (gone.count(st.back().second)) { gone.erase(st.back().second); st.pop_back(); }
            auto e = st.back();
            if (o.op == "pop") { st.pop_back(); gone.insert(e.second); }
            out.push_back(e.first);
        } else {
            while (gone.count(heap.top().second)) { gone.erase(heap.top().second); heap.pop(); }
            auto e = heap.top();
            if (o.op == "popMax") { heap.pop(); gone.insert(e.second); }
            out.push_back(e.first);
        }
    }
    return out;
}
