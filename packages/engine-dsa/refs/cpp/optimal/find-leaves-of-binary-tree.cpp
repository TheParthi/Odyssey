static int leafHeight(TreeNode* node, vector<vector<int>>& out) {
    if (node == nullptr) return -1;
    int h = max(leafHeight(node->left, out), leafHeight(node->right, out)) + 1;
    if (h == (int)out.size()) out.push_back({});
    out[h].push_back(node->val);
    return h;
}

vector<vector<int>> solve(TreeNode* root) {
    vector<vector<int>> out;
    leafHeight(root, out);
    return out;
}
