vector<int> solve(int n, vector<Op>& ops) {
    vector<char> cells((size_t)n * n * n, 0);
    vector<int> answers;
    for (auto& o : ops) {
        if (o.op == "activate" || o.op == "deactivate") {
            size_t at = ((size_t)*o.a1 * n + *o.a2) * n + *o.a3;
            cells[at] = o.op == "activate" ? 1 : 0;
        } else {
            int best = n - 1, bestCount = -1;
            for (int x = n - 1; x >= 0; x--) {
                int count = 0;
                for (int y = 0; y < n; y++)
                    for (int z = 0; z < n; z++) count += cells[((size_t)x * n + y) * n + z];
                if (count > bestCount) { best = x; bestCount = count; }
            }
            answers.push_back(best);
        }
    }
    return answers;
}
