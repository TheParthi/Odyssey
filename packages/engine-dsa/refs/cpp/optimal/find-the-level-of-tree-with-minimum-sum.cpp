int solve(TreeNode* root) {
    deque<TreeNode*> queue = {root};
    int level = 0, best = 0;
    long long bestSum = LLONG_MAX;
    while (!queue.empty()) {
        level++;
        size_t size = queue.size();
        long long sum = 0;
        for (size_t k = 0; k < size; k++) {
            TreeNode* node = queue.front();
            queue.pop_front();
            sum += node->val;
            if (node->left != nullptr) queue.push_back(node->left);
            if (node->right != nullptr) queue.push_back(node->right);
        }
        if (sum < bestSum) { bestSum = sum; best = level; }
    }
    return best;
}
