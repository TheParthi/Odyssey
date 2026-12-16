vector<vector<int>> solve(TreeNode* tree) {
    vector<int> pre, ino, post;
    if (tree) {
        vector<pair<TreeNode*, int>> stack{{tree, 1}};
        while (!stack.empty()) {
            auto& top = stack.back();
            TreeNode* node = top.first;
            if (top.second == 1) {
                pre.push_back(node->val);
                top.second = 2;
                if (node->left) stack.push_back({node->left, 1});
            } else if (top.second == 2) {
                ino.push_back(node->val);
                top.second = 3;
                if (node->right) stack.push_back({node->right, 1});
            } else {
                post.push_back(node->val);
                stack.pop_back();
            }
        }
    }
    return {ino, pre, post};
}
