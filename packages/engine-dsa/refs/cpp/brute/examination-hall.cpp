class ExamRoom {
    int n;
    vector<int> taken;

public:
    ExamRoom(int n) : n(n) {}

    int seat() {
        int best = 0;
        long long bestDist = -1;
        for (int c = 0; c < n; c++) {
            long long d = LLONG_MAX;
            for (int q : taken) d = min(d, llabs((long long)c - q));
            if (d > bestDist) {
                best = c;
                bestDist = d;
            }
        }
        taken.push_back(best);
        return best;
    }

    void leave(int p) {
        taken.erase(remove(taken.begin(), taken.end(), p), taken.end());
    }
};

vector<int> solve(int n, vector<Op>& ops) {
    ExamRoom room(n);
    vector<int> out;
    for (auto& o : ops) {
        if (o.op == "leave") room.leave(o.a1);
        else out.push_back(room.seat());
    }
    return out;
}
