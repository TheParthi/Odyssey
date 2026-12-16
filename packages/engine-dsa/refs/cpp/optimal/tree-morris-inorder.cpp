vector<int> solve(TreeNode* tree) {
    vector<int> out;
    TreeNode* cur = tree;
    while (cur) {
        if (cur->left == nullptr) {
            out.push_back(cur->val);
            cur = cur->right;
        } else {
            TreeNode* pred = cur->left;
            while (pred->right && pred->right != cur) pred = pred->right;
            if (pred->right == nullptr) {
                pred->right = cur;
                cur = cur->left;
            } else {
                pred->right = nullptr;
                out.push_back(cur->val);
                cur = cur->right;
            }
        }
    }
    return out;
}
