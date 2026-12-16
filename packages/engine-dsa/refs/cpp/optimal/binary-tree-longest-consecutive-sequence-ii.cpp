static pair<int, int> consec2(TreeNode* node, int& answer) {
    if (node == nullptr) return {0, 0};
    auto left = consec2(node->left, answer);
    auto right = consec2(node->right, answer);
    int inc = 1, dec = 1;
    if (node->left != nullptr && node->left->val == node->val + 1) inc = left.first + 1;
    if (node->left != nullptr && node->left->val == node->val - 1) dec = left.second + 1;
    if (node->right != nullptr && node->right->val == node->val + 1) inc = max(inc, right.first + 1);
    if (node->right != nullptr && node->right->val == node->val - 1) dec = max(dec, right.second + 1);
    answer = max(answer, inc + dec - 1);
    return {inc, dec};
}

int solve(TreeNode* root) {
    int answer = 0;
    consec2(root, answer);
    return answer;
}
