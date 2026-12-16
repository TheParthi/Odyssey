struct DNode {
    int val;
    DNode* prev = nullptr;
    DNode* next = nullptr;
};

vector<vector<int>> solve(vector<int>& values, int target) {
    DNode* head = nullptr;
    for (int i = (int)values.size() - 1; i >= 0; i--) {
        DNode* node = new DNode{values[i], nullptr, head};
        if (head) head->prev = node;
        head = node;
    }
    vector<vector<int>> pairs;
    for (DNode* a = head; a; a = a->next)
        for (DNode* b = a->next; b; b = b->next)
            if (a->val + b->val == target) pairs.push_back({a->val, b->val});
    return pairs;
}
