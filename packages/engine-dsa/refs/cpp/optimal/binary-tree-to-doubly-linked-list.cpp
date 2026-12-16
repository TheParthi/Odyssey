static void convertDll(TreeNode* node, TreeNode*& head, TreeNode*& prev) {
    if (node == nullptr) return;
    convertDll(node->left, head, prev);
    if (prev == nullptr) head = node;
    else { prev->right = node; node->left = prev; }
    prev = node;
    convertDll(node->right, head, prev);
}

Result solve(TreeNode* root) {
    TreeNode* head = nullptr;
    TreeNode* prev = nullptr;
    convertDll(root, head, prev);
    Result r;
    TreeNode* cur = head;
    TreeNode* tail = nullptr;
    while (cur != nullptr) { r.forward.push_back(cur->val); tail = cur; cur = cur->right; }
    while (tail != nullptr) { r.backward.push_back(tail->val); tail = tail->left; }
    return r;
}
