vector<int> solve(vector<Query>& queries) {
    vector<int> out;
    for (auto& q : queries) {
        int n = q.a1;
        int ticks = 0;
        if (q.op == "A") {
            for (int i = 1; i <= n; i++) ticks++;
        } else if (q.op == "B") {
            for (int i = 1; i <= n; i++) {
                for (int j = 1; j <= i; j++) ticks++;
            }
        } else if (q.op == "C") {
            long long i = 1;
            while (i <= n) {
                ticks++;
                i = 2 * i;
            }
        } else {
            for (int i = 1; i <= n; i++) {
                long long j = 1;
                while (j <= n) {
                    ticks++;
                    j = 2 * j;
                }
            }
        }
        out.push_back(ticks);
    }
    return out;
}
