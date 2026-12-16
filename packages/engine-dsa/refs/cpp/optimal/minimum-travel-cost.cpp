vector<int> solve(TreeNode* root, vector<int>& cost, vector<vector<int>>& queries) {
    int n = cost.size();
    vector<int> up(n + 1, 0), depth(n + 1, 0), order;
    vector<TreeNode*> queue = {root};
    for (size_t head = 0; head < queue.size(); head++) {
        TreeNode* node = queue[head];
        order.push_back(node->val);
        for (TreeNode* ch : {node->left, node->right}) {
            if (ch) {
                up[ch->val] = node->val;
                depth[ch->val] = depth[node->val] + 1;
                queue.push_back(ch);
            }
        }
    }
    vector<int> visits(n + 1, 0);
    for (auto& q : queries) {
        int a = q[0], b = q[1];
        while (depth[a] > depth[b]) a = up[a];
        while (depth[b] > depth[a]) b = up[b];
        while (a != b) { a = up[a]; b = up[b]; }
        visits[q[0]]++;
        visits[q[1]]++;
        visits[a]--;
        if (up[a] != 0) visits[up[a]]--;
    }
    vector<int> total(n, 0);
    for (int k = n - 1; k >= 0; k--) {
        int v = order[k];
        if (up[v] != 0) visits[up[v]] += visits[v];
        int price = cost[v - 1];
        for (int t = 0; t < visits[v] && price > 0; t++) {
            total[v - 1] += price;
            price /= 2;
        }
    }
    return total;
}
