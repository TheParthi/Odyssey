struct BruteLogger {
    vector<pair<int, string>> printed;
    bool shouldPrintMessage(int t, const string& msg) {
        for (auto& p : printed) {
            if (p.second == msg && t - p.first < 10) return false;
        }
        printed.push_back({t, msg});
        return true;
    }
};

vector<bool> solve(vector<Op>& ops) {
    BruteLogger logger;
    vector<bool> out;
    for (auto& o : ops) out.push_back(logger.shouldPrintMessage(o.a0, o.a1));
    return out;
}
