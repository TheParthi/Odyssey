vector<string> solve(int root, vector<vector<int>>& children) {
    vector<string> logs;
    vector<array<int, 3>> stack;
    int deepest = 0;
    if (root != -1) stack.push_back({root, 0, 0});
    while (!stack.empty()) {
        auto& f = stack.back();
        if (f[2] == 0) {
            logs.push_back("ENTER " + to_string(f[0]) + " " + to_string(f[1]));
            deepest = max(deepest, (int)stack.size());
        }
        if (f[2] == 2) {
            logs.push_back("EXIT " + to_string(f[0]) + " " + to_string(f[1]));
            stack.pop_back();
        } else {
            int child = children[f[0]][f[2]];
            f[2]++;
            int d = f[1];
            if (child != -1) stack.push_back({child, d + 1, 0});
        }
    }
    logs.push_back("DEPTH " + to_string(deepest));
    return logs;
}
