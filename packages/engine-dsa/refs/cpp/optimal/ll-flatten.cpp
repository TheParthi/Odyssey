struct FNode {
    int val;
    FNode* next = nullptr;
    FNode* child;
    FNode(int v, FNode* c) : val(v), child(c) {}
};

vector<int> solve(vector<vector<int>>& lists) {
    FNode* head = nullptr;
    for (int r = (int)lists.size() - 1; r >= 0; r--) {
        FNode* top = nullptr;
        for (int i = (int)lists[r].size() - 1; i >= 0; i--) top = new FNode(lists[r][i], top);
        top->next = head;
        head = top;
    }
    FNode* result = nullptr;
    FNode* col = head;
    while (col) {
        FNode* nextCol = col->next;
        col->next = nullptr;
        FNode dummy(0, nullptr);
        FNode* tail = &dummy;
        FNode* a = result;
        FNode* b = col;
        while (a && b) {
            if (a->val <= b->val) { tail->child = a; a = a->child; }
            else { tail->child = b; b = b->child; }
            tail = tail->child;
        }
        tail->child = a ? a : b;
        result = dummy.child;
        col = nextCol;
    }
    vector<int> out;
    for (FNode* cur = result; cur; cur = cur->child) out.push_back(cur->val);
    return out;
}
