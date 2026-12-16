static void writeS(TreeNode* node, string& s) {
    if (!s.empty()) s += ',';
    if (!node) { s += '#'; return; }
    s += to_string(node->val);
    writeS(node->left, s);
    writeS(node->right, s);
}

static TreeNode* readS(const vector<string>& items, size_t& next) {
    const string& item = items[next++];
    if (item == "#") return nullptr;
    TreeNode* node = new TreeNode(stoi(item));
    node->left = readS(items, next);
    node->right = readS(items, next);
    return node;
}

TreeNode* solve(TreeNode* tree) {
    string data;
    writeS(tree, data);
    vector<string> items;
    string cur;
    for (char c : data) {
        if (c == ',') { items.push_back(cur); cur.clear(); }
        else cur += c;
    }
    items.push_back(cur);
    size_t next = 0;
    return readS(items, next);
}
