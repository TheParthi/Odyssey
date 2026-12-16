static int reachPQ(TreeNode* node, int p, int q, int& answer) {
    if (node == nullptr) return -1;
    int left = reachPQ(node->left, p, q, answer);
    int right = reachPQ(node->right, p, q, answer);
    bool here = node->val == p || node->val == q;
    int below = max(left, right);
    if (left >= 0 && right >= 0) answer = left + right + 2;
    else if (here && below >= 0) answer = below + 1;
    else if (here) return 0;
    else if (below >= 0) return below + 1;
    return -1;
}

int solve(TreeNode* root, int p, int q) {
    if (p == q) return 0;
    int answer = -1;
    reachPQ(root, p, q, answer);
    return answer;
}
