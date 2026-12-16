vector<optional<int>> solve(vector<optional<int>>& tree, int p, int q) {
    int n = 0;
    for (auto& t : tree) if (t.has_value()) n = max(n, *t + 1);
    vector<vector<int>> kids(n);
    vector<char> seen(n, 0);
    deque<int> queue = {*tree[0]};
    seen[*tree[0]] = 1;
    size_t i = 2;
    while (!queue.empty()) {
        int x = queue.front();
        queue.pop_front();
        while (i < tree.size() && tree[i].has_value()) {
            kids[x].push_back(*tree[i]);
            seen[*tree[i]] = 1;
            queue.push_back(*tree[i]);
            i++;
        }
        i++;
    }
    int root = *tree[0];
    int pp = -1;
    int qp = -1;
    for (int v = 0; v < n; v++) {
        if (!seen[v]) continue;
        if (find(kids[v].begin(), kids[v].end(), p) != kids[v].end()) pp = v;
        if (find(kids[v].begin(), kids[v].end(), q) != kids[v].end()) qp = v;
    }
    bool under = false;
    vector<int> stack = {p};
    while (!stack.empty()) {
        int x = stack.back();
        stack.pop_back();
        if (x == q) under = true;
        for (int c : kids[x]) stack.push_back(c);
    }
    if (pp != q && under) {
        kids[qp].erase(find(kids[qp].begin(), kids[qp].end(), q));
        if (pp == -1) root = q;
        else *find(kids[pp].begin(), kids[pp].end(), p) = q;
        kids[q].push_back(p);
    } else if (pp != q) {
        kids[pp].erase(find(kids[pp].begin(), kids[pp].end(), p));
        kids[q].push_back(p);
    }
    vector<optional<int>> out = {root, nullopt};
    queue.push_back(root);
    while (!queue.empty()) {
        int x = queue.front();
        queue.pop_front();
        for (int c : kids[x]) {
            out.push_back(c);
            queue.push_back(c);
        }
        out.push_back(nullopt);
    }
    while (!out.back().has_value()) out.pop_back();
    return out;
}
