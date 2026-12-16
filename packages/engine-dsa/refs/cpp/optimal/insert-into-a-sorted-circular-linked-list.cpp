struct Node2 {
    int val;
    Node2* next;
    Node2(int v, Node2* n) : val(v), next(n) {}
};

vector<int> solve(vector<int>& values, int insertVal) {
    Node2 *head = nullptr, *tail = nullptr;
    for (int i = (int)values.size() - 1; i >= 0; i--) {
        head = new Node2(values[i], head);
        if (!tail) tail = head;
    }
    if (tail) tail->next = head;
    Node2* node = new Node2(insertVal, nullptr);
    if (!head) { node->next = node; head = node; }
    else {
        Node2 *prev = head, *cur = head->next;
        while (cur != head) {
            if (prev->val <= insertVal && insertVal <= cur->val) break;
            if (prev->val > cur->val && (insertVal >= prev->val || insertVal <= cur->val)) break;
            prev = cur;
            cur = cur->next;
        }
        node->next = cur;
        prev->next = node;
    }
    vector<int> out{head->val};
    for (Node2* p = head->next; p != head; p = p->next) out.push_back(p->val);
    return out;
}
