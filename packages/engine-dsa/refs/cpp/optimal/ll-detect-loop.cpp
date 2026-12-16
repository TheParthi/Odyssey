struct SNode {
    int val;
    SNode* next;
    SNode(int v, SNode* n) : val(v), next(n) {}
};

bool solve(vector<int>& values, int pos) {
    int n = values.size();
    vector<SNode*> nodes(n);
    for (int i = n - 1; i >= 0; i--) nodes[i] = new SNode(values[i], i + 1 < n ? nodes[i + 1] : nullptr);
    if (pos >= 0) nodes[n - 1]->next = nodes[pos];
    SNode* slow = n > 0 ? nodes[0] : nullptr;
    SNode* fast = slow;
    while (fast && fast->next) {
        slow = slow->next;
        fast = fast->next->next;
        if (slow == fast) return true;
    }
    return false;
}
