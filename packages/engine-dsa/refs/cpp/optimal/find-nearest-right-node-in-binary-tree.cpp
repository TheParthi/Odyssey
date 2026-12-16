static void visitRight(TreeNode* node, int depth, int u, int& goal, optional<int>& answer, bool& done) {
    if (node == nullptr || done) return;
    if (depth == goal) { answer = node->val; done = true; return; }
    if (node->val == u) goal = depth;
    visitRight(node->left, depth + 1, u, goal, answer, done);
    visitRight(node->right, depth + 1, u, goal, answer, done);
}

optional<int> solve(TreeNode* root, int u) {
    int goal = -1;
    optional<int> answer = nullopt;
    bool done = false;
    visitRight(root, 0, u, goal, answer, done);
    return answer;
}
