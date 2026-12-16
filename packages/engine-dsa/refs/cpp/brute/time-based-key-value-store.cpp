class TimeMap {
    vector<tuple<string, int, string>> log;

public:
    void set(const string& key, const string& value, int time) { log.emplace_back(key, time, value); }

    string get(const string& key, int time) {
        int best = 0;
        string ans = "";
        for (auto& [k, t, v] : log) {
            if (k == key && t <= time && t > best) {
                best = t;
                ans = v;
            }
        }
        return ans;
    }
};

vector<string> solve(vector<Op>& ops) {
    TimeMap tm;
    vector<string> out;
    for (auto& o : ops) {
        if (o.op == "set") tm.set(o.a1, o.a2, o.a3);
        else out.push_back(tm.get(o.a1, o.a3));
    }
    return out;
}
