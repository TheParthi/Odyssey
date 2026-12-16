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

vector<int> solve(vector<int>& values, int k) {
    SNode dummy(0, build(values));
    SNode* groupPrev = &dummy;
    while (true) {
        SNode* kth = groupPrev;
        for (int i = 0; i < k && kth; i++) kth = kth->next;
        if (!kth) break;
        SNode* groupNext = kth->next;
        SNode* prev = groupNext;
        SNode* cur = groupPrev->next;
        while (cur != groupNext) {
            SNode* next = cur->next;
            cur->next = prev;
            prev = cur;
            cur = next;
        }
        SNode* first = groupPrev->next;
        groupPrev->next = kth;
        groupPrev = first;
    }
    return toVector(dummy.next);
}
