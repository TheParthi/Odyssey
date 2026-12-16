string solve(int size, vector<Op>& ops) {
    map<int, int> used;
    string out;
    bool first = true;
    for (auto& o : ops) {
        string line;
        if (o.kind == "free") line = used.erase(o.n) ? "ok" : "invalid";
        else {
            int at = 0;
            for (auto& [s, len] : used) { if (s - at >= o.n) break; at = s + len; }
            if (size - at >= o.n) { used[at] = o.n; line = to_string(at); }
            else line = "null";
        }
        if (!first) out += '\n';
        out += line;
        first = false;
    }
    return out;
}
