struct DNode {
    int val;
    DNode* prev = nullptr;
    DNode* next = nullptr;
};

vector<int> solve(vector<int>& values) {
    DNode* head = nullptr;
    for (int i = (int)values.size() - 1; i >= 0; i--) {
        DNode* node = new DNode{values[i], nullptr, head};
        if (head) head->prev = node;
        head = node;
    }
    vector<int> stack;
    for (DNode* cur = head; cur; cur = cur->next) stack.push_back(cur->val);
    for (DNode* cur = head; cur; cur = cur->next) { cur->val = stack.back(); stack.pop_back(); }
    DNode* last = nullptr;
    for (DNode* cur = head; cur; cur = cur->next) last = cur;
    vector<int> out;
    for (DNode* cur = last; cur; cur = cur->prev) out.push_back(cur->val);
    reverse(out.begin(), out.end());
    return out;
}
