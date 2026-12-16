void visitNode(int u, int depth, vector<vector<int>>& children, vector<string>& logs, int& active, int& deepest) {
    if (u == -1) return;
    active++;
    deepest = max(deepest, active);
    logs.push_back("ENTER " + to_string(u) + " " + to_string(depth));
    visitNode(children[u][0], depth + 1, children, logs, active, deepest);
    visitNode(children[u][1], depth + 1, children, logs, active, deepest);
    logs.push_back("EXIT " + to_string(u) + " " + to_string(depth));
    active--;
}

vector<string> solve(int root, vector<vector<int>>& children) {
    vector<string> logs;
    int active = 0, deepest = 0;
    visitNode(root, 0, children, logs, active, deepest);
    logs.push_back("DEPTH " + to_string(deepest));
    return logs;
}
