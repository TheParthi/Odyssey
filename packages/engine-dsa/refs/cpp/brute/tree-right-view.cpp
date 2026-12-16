static void walkR(TreeNode* node, int depth, vector<pair<int, int>>& seen) {
    if (!node) return;
    seen.push_back({depth, node->val});
    walkR(node->left, depth + 1, seen);
    walkR(node->right, depth + 1, seen);
}

vector<int> solve(TreeNode* tree) {
    vector<pair<int, int>> seen;
    walkR(tree, 0, seen);
    vector<int> out;
    for (auto& [depth, val] : seen) {
        if (depth >= (int)out.size()) out.resize(depth + 1);
        out[depth] = val;
    }
    return out;
}
