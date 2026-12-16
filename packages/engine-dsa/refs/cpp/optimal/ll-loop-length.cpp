struct SNode {
    int val;
    SNode* next;
    SNode(int v, SNode* n) : val(v), next(n) {}
};

static SNode* build(const vector<int>& v) {
    SNode* head = nullptr;
    for (int i = (int)v.size() - 1; i >= 0; i--) head = new SNode(v[i], head);
    return head;
}

static vector<int> toVector(SNode* head) {
    vector<int> out;
    for (SNode* p = head; p; p = p->next) out.push_back(p->val);
    return out;
}

int solve(vector<int>& values, int pos) {
    SNode* head = build(values);
    if (pos >= 0) {
        SNode* at = head;
        for (int i = 0; i < pos; i++) at = at->next;
        SNode* tail = head;
        while (tail->next) tail = tail->next;
        tail->next = at;
    }
    SNode* slow = head;
    SNode* fast = head;
    while (fast && fast->next) {
        slow = slow->next;
        fast = fast->next->next;
        if (slow == fast) {
            int count = 1;
            for (SNode* cur = slow->next; cur != slow; cur = cur->next) count++;
            return count;
        }
    }
    return 0;
}
