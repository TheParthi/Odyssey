struct LNode {
    int val;
    LNode* next;
};

LNode* prependList(const vector<int>& a, LNode* tail) {
    LNode* head = tail;
    for (int i = (int)a.size() - 1; i >= 0; i--) head = new LNode{a[i], head};
    return head;
}

int solve(vector<int>& a, vector<int>& b, vector<int>& shared) {
    LNode* common = prependList(shared, nullptr);
    LNode* headA = prependList(a, common);
    LNode* headB = prependList(b, common);
    unordered_set<LNode*> seen;
    for (LNode* p = headA; p; p = p->next) seen.insert(p);
    for (LNode* p = headB; p; p = p->next) if (seen.count(p)) return p->val;
    return -1;
}
