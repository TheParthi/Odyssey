struct BruteLeaderboard {
    map<int, int> score;
    void addScore(int playerId, int s) { score[playerId] += s; }
    int top(int K) {
        vector<int> all;
        for (auto& p : score) all.push_back(p.second);
        sort(all.begin(), all.end(), greater<int>());
        int sum = 0;
        for (int t = 0; t < K && t < (int)all.size(); t++) sum += all[t];
        return sum;
    }
    void reset(int playerId) { score.erase(playerId); }
};

vector<optional<int>> solve(vector<Op>& ops) {
    BruteLeaderboard board;
    vector<optional<int>> out;
    for (auto& o : ops) {
        if (o.op == "add") { board.addScore(o.a1, o.a2); out.push_back(nullopt); }
        else if (o.op == "top") { out.push_back(board.top(o.a1)); }
        else { board.reset(o.a1); out.push_back(nullopt); }
    }
    return out;
}
