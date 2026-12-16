static int chainStep(TreeNode* node, int step) {
    int best = 1;
    if (node->left != nullptr && node->left->val == node->val + step) best = max(best, 1 + chainStep(node->left, step));
    if (node->right != nullptr && node->right->val == node->val + step) best = max(best, 1 + chainStep(node->right, step));
    return best;
}

int solve(TreeNode* root) {
    int answer = 0;
    vector<TreeNode*> stack = {root};
    while (!stack.empty()) {
        TreeNode* node = stack.back();
        stack.pop_back();
        int up = chainStep(node, 1);
        int down = chainStep(node, -1);
        answer = max(answer, up + down - 1);
        if (node->left != nullptr) stack.push_back(node->left);
        if (node->right != nullptr) stack.push_back(node->right);
    }
    return answer;
}
