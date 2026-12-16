static TreeNode* buildFromText(const string& text) {
    if (text.empty()) return nullptr;
    size_t i = 0;
    while (i < text.size() && text[i] != '(') i++;
    TreeNode* node = new TreeNode(stoi(text.substr(0, i)));
    if (i == text.size()) return node;
    int depth = 1;
    size_t j = i + 1;
    while (depth > 0) {
        if (text[j] == '(') depth++;
        else if (text[j] == ')') depth--;
        j++;
    }
    node->left = buildFromText(text.substr(i + 1, j - 1 - (i + 1)));
    if (j < text.size()) node->right = buildFromText(text.substr(j + 1, text.size() - 1 - (j + 1)));
    return node;
}

TreeNode* solve(string& s) {
    return buildFromText(s);
}
