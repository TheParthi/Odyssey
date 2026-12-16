TreeNode* solve(string& s) {
    vector<TreeNode*> stack;
    TreeNode* root = nullptr;
    size_t i = 0;
    while (i < s.size()) {
        if (s[i] == '(') i++;
        else if (s[i] == ')') { stack.pop_back(); i++; }
        else {
            size_t j = i + 1;
            while (j < s.size() && isdigit((unsigned char)s[j])) j++;
            TreeNode* node = new TreeNode(stoi(s.substr(i, j - i)));
            TreeNode* parent = stack.empty() ? nullptr : stack.back();
            if (parent == nullptr) root = node;
            else if (parent->left == nullptr) parent->left = node;
            else parent->right = node;
            stack.push_back(node);
            i = j;
        }
    }
    return root;
}
