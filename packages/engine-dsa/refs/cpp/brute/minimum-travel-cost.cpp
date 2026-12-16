static bool mtcPathTo(TreeNode* node, int target, vector<int>& path) {
    if (node == nullptr) return false;
    path.push_back(node->val);
    if (node->val == target) return true;
    bool found = mtcPathTo(node->left, target, path);
    if (found) return true;
    found = mtcPathTo(node->right, target, path);
    if (found) return true;
    path.pop_back();
    return false;
}

vector<int> solve(TreeNode* root, vector<int>& cost, vector<vector<int>>& queries) {
    vector<int> now = cost;
    vector<int> total(cost.size(), 0);
    for (auto& q : queries) {
        vector<int> px, py;
        mtcPathTo(root, q[0], px);
        mtcPathTo(root, q[1], py);
        size_t same = 0;
        while (same < px.size() && same < py.size() && px[same] == py[same]) same++;
        vector<int> route(px.begin() + (same - 1), px.end());
        route.insert(route.end(), py.begin() + same, py.end());
        for (int v : route) {
            total[v - 1] += now[v - 1];
            now[v - 1] = now[v - 1] / 2;
        }
    }
    return total;
}
