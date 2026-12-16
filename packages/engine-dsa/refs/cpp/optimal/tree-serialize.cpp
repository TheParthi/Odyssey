static string serializeTree(TreeNode* root) {
    string data;
    queue<TreeNode*> todo;
    todo.push(root);
    bool firstItem = true;
    while (!todo.empty()) {
        TreeNode* node = todo.front(); todo.pop();
        if (!firstItem) data += ',';
        firstItem = false;
        if (node == nullptr) {
            data += '#';
        } else {
            data += to_string(node->val);
            todo.push(node->left);
            todo.push(node->right);
        }
    }
    return data;
}

static TreeNode* deserializeTree(const string& data) {
    vector<string> items;
    stringstream ss(data);
    string item;
    while (getline(ss, item, ',')) items.push_back(item);
    if (items[0] == "#") return nullptr;
    TreeNode* top = new TreeNode(stoi(items[0]));
    queue<TreeNode*> wait;
    wait.push(top);
    size_t next = 1;
    while (!wait.empty()) {
        TreeNode* node = wait.front(); wait.pop();
        const string& l = items[next++];
        if (l != "#") { node->left = new TreeNode(stoi(l)); wait.push(node->left); }
        const string& r = items[next++];
        if (r != "#") { node->right = new TreeNode(stoi(r)); wait.push(node->right); }
    }
    return top;
}

TreeNode* solve(TreeNode* tree) {
    return deserializeTree(serializeTree(tree));
}
