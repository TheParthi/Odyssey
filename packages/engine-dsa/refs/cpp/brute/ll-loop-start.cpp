struct LNode {
    int val;
    LNode* next = nullptr;
};

int solve(vector<int>& values, int pos) {
    int n = values.size();
    vector<LNode*> nodes;
    for (int v : values) nodes.push_back(new LNode{v});
    for (int i = 0; i + 1 < n; i++) nodes[i]->next = nodes[i + 1];
    if (pos >= 0) nodes[n - 1]->next = nodes[pos];
    LNode* head = n > 0 ? nodes[0] : nullptr;
    unordered_set<LNode*> seen;
    for (LNode* cur = head; cur; cur = cur->next) {
        if (seen.count(cur)) return find(nodes.begin(), nodes.end(), cur) - nodes.begin();
        seen.insert(cur);
    }
    return -1;
}
