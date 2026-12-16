struct SNode {
    int val, index;
    SNode* next = nullptr;
    SNode(int v, int i) : val(v), index(i) {}
};

int solve(vector<int>& values, int pos) {
    int n = values.size();
    vector<SNode*> nodes(n);
    for (int i = 0; i < n; i++) nodes[i] = new SNode(values[i], i);
    for (int i = 0; i + 1 < n; i++) nodes[i]->next = nodes[i + 1];
    if (pos >= 0) nodes[n - 1]->next = nodes[pos];
    SNode* head = n > 0 ? nodes[0] : nullptr;
    SNode* slow = head;
    SNode* fast = head;
    while (fast && fast->next) {
        slow = slow->next;
        fast = fast->next->next;
        if (slow == fast) {
            SNode* entry = head;
            while (entry != slow) {
                entry = entry->next;
                slow = slow->next;
            }
            return entry->index;
        }
    }
    return -1;
}
