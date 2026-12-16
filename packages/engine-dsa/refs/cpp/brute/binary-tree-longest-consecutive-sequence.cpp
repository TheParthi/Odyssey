static int chainFrom(TreeNode* node) {
    int best = 1;
    if (node->left != nullptr && node->left->val == node->val + 1) best = max(best, 1 + chainFrom(node->left));
    if (node->right != nullptr && node->right->val == node->val + 1) best = max(best, 1 + chainFrom(node->right));
    return best;
}

int solve(TreeNode* root) {
    int answer = 0;
    vector<TreeNode*> stack = {root};
    while (!stack.empty()) {
        TreeNode* node = stack.back();
        stack.pop_back();
        answer = max(answer, chainFrom(node));
        if (node->left != nullptr) stack.push_back(node->left);
        if (node->right != nullptr) stack.push_back(node->right);
    }
    return answer;
}
