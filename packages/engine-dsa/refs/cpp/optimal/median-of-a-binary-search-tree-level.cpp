int solve(TreeNode* root, int level) {
    vector<TreeNode*> row;
    if (root != nullptr) row.push_back(root);
    int depth = 0;
    while (depth < level && !row.empty()) {
        vector<TreeNode*> below;
        for (TreeNode* n : row) {
            if (n->left) below.push_back(n->left);
            if (n->right) below.push_back(n->right);
        }
        row = below;
        depth++;
    }
    if (row.empty()) return -1;
    return row[row.size() / 2]->val;
}
