static int countPQ(TreeNode* node, int p, int q, optional<int>& answer) {
    if (node == nullptr) return 0;
    int left = countPQ(node->left, p, q, answer);
    int right = countPQ(node->right, p, q, answer);
    int here = (node->val == p || node->val == q) ? 1 : 0;
    int total = left + right + here;
    if (total == 2 && !answer.has_value()) answer = node->val;
    return total;
}

optional<int> solve(TreeNode* root, int p, int q) {
    optional<int> answer = nullopt;
    countPQ(root, p, q, answer);
    return answer;
}
