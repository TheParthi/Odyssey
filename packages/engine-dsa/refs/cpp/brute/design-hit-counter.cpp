vector<int> solve(vector<Op>& ops) {
    vector<int> times;
    vector<int> out;
    for (Op& o : ops) {
        if (o.op == "hit") {
            times.push_back(o.a1);
        } else {
            int count = 0;
            for (int s : times) {
                if (s > o.a1 - 300) count++;
            }
            out.push_back(count);
        }
    }
    return out;
}
