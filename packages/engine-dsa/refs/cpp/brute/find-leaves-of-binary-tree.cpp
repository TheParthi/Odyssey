vector<vector<int>> solve(TreeNode* root) {
    vector<vector<int>> out;
    unordered_set<TreeNode*> gone;
    while (!gone.count(root)) {
        vector<int> round;
        vector<TreeNode*> stack = {root};
        while (!stack.empty()) {
            TreeNode* node = stack.back();
            stack.pop_back();
            bool left = node->left != nullptr && !gone.count(node->left);
            bool right = node->right != nullptr && !gone.count(node->right);
            if (!left && !right) {
                gone.insert(node);
                round.push_back(node->val);
            }
            if (right) stack.push_back(node->right);
            if (left) stack.push_back(node->left);
        }
        out.push_back(round);
    }
    return out;
}
