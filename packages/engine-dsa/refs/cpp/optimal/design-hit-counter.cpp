vector<int> solve(vector<Op>& ops) {
    deque<int> times;
    vector<int> out;
    for (auto& o : ops) {
        if (o.op == "hit") times.push_back(o.a1);
        else {
            while (!times.empty() && times.front() <= o.a1 - 300) times.pop_front();
            out.push_back(times.size());
        }
    }
    return out;
}
