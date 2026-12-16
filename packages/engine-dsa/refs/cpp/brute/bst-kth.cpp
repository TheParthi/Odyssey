static void walkK(TreeNode* node, vector<int>& vals) {
    if (!node) return;
    walkK(node->left, vals);
    vals.push_back(node->val);
    walkK(node->right, vals);
}

vector<int> solve(TreeNode* tree, int k) {
    vector<int> vals;
    walkK(tree, vals);
    return {vals[k - 1], vals[vals.size() - k]};
}
