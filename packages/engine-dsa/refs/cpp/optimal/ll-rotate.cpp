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
    SNode* head = build(values);
    if (head && k > 0) {
        int n = 1;
        SNode* tail = head;
        while (tail->next) { tail = tail->next; n++; }
        int steps = k % n;
        if (steps > 0) {
            SNode* newTail = head;
            for (int i = 1; i < n - steps; i++) newTail = newTail->next;
            tail->next = head;
            head = newTail->next;
            newTail->next = nullptr;
        }
    }
    return toVector(head);
}
