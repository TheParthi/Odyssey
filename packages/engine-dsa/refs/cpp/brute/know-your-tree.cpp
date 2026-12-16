int parentOf(vector<vector<int>>& children, int x) {
    for (int u = 0; u < (int)children.size(); u++) {
        if (children[u][0] == x || children[u][1] == x) return u;
    }
    return -1;
}

vector<vector<string>> solve(vector<vector<int>>& children) {
    int n = children.size();
    vector<vector<string>> rows;
    for (int v = 0; v < n; v++) {
        int parent = parentOf(children, v);
        int depth = 0;
        int up = parent;
        while (up != -1) {
            depth++;
            up = parentOf(children, up);
        }
        string type = "LEAF";
        if (parent == -1) type = "ROOT";
        else if (children[v][0] != -1 || children[v][1] != -1) type = "INTERNAL";
        rows.push_back({to_string(v), to_string(parent), to_string(depth), type});
    }
    return rows;
}
