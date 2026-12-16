int solve(TreeNode* root) {
    long long best = LLONG_MIN;
    vector<TreeNode*> nodeStack = {root};
    vector<vector<int>> pathStack = {{root->val}};
    while (!nodeStack.empty()) {
        TreeNode* node = nodeStack.back();
        nodeStack.pop_back();
        vector<int> path = pathStack.back();
        pathStack.pop_back();
        long long score = 0;
        for (size_t k = 0; k < path.size(); k++) score += (long long)(k + 1) * path[path.size() - 1 - k];
        if (score > best) best = score;
        if (node->left != nullptr) {
            nodeStack.push_back(node->left);
            vector<int> next = path;
            next.push_back(node->left->val);
            pathStack.push_back(next);
        }
        if (node->right != nullptr) {
            nodeStack.push_back(node->right);
            vector<int> next = path;
            next.push_back(node->right->val);
            pathStack.push_back(next);
        }
    }
    return (int)best;
}
