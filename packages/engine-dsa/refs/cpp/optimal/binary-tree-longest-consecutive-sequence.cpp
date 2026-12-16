static void consecDfs(TreeNode* node, int parentVal, int length, int& answer) {
    if (node == nullptr) return;
    int run = node->val == parentVal + 1 ? length + 1 : 1;
    answer = max(answer, run);
    consecDfs(node->left, node->val, run, answer);
    consecDfs(node->right, node->val, run, answer);
}

int solve(TreeNode* root) {
    int answer = 0;
    consecDfs(root, root->val, 0, answer);
    return answer;
}
