struct DNode {
    int val;
    DNode* prev = nullptr;
    DNode* next = nullptr;
};

vector<int> solve(vector<int>& values) {
    DNode* head = nullptr;
    for (int v : values) {
        DNode* node = new DNode{v};
        if (!head) head = node;
        else {
            DNode* cur = head;
            while (cur->next) cur = cur->next;
            cur->next = node;
            node->prev = cur;
        }
    }
    DNode* last = nullptr;
    for (DNode* cur = head; cur; cur = cur->next) last = cur;
    vector<int> out;
    for (DNode* cur = last; cur; cur = cur->prev) out.push_back(cur->val);
    reverse(out.begin(), out.end());
    return out;
}
