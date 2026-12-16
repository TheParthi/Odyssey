static void ps2(TreeNode* n, int left, vector<int>& path, vector<vector<int>>& out) {
    if (!n) return;
    path.push_back(n->val);
    left -= n->val;
    if (!n->left && !n->right) { if (left == 0) out.push_back(path); }
    else { ps2(n->left, left, path, out); ps2(n->right, left, path, out); }
    path.pop_back();
}
vector<vector<int>> solve(TreeNode* root, int targetSum) {
    vector<vector<int>> out;
    vector<int> path;
    ps2(root, targetSum, path, out);
    return out;
}
