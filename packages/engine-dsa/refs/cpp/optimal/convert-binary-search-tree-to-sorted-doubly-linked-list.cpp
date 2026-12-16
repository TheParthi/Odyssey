static void linkIn(TreeNode* node, TreeNode*& head, TreeNode*& prev) {
    if (node == nullptr) return;
    linkIn(node->left, head, prev);
    if (prev == nullptr) head = node; else { prev->right = node; node->left = prev; }
    prev = node;
    linkIn(node->right, head, prev);
}

Result solve(TreeNode* root) {
    TreeNode *head = nullptr, *prev = nullptr;
    linkIn(root, head, prev);
    Result res;
    if (head != nullptr) {
        head->left = prev; prev->right = head;
        TreeNode* cur = head;
        do { res.forward.push_back(cur->val); cur = cur->right; } while (cur != head);
        cur = head->left;
        for (size_t k = 0; k < res.forward.size(); k++) { res.backward.push_back(cur->val); cur = cur->left; }
    }
    return res;
}
