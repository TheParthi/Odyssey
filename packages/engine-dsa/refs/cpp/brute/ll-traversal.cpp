struct TNode {
    int val;
    TNode* next;
};

vector<int> solve(vector<int>& values) {
    TNode* head = nullptr;
    for (int i = (int)values.size() - 1; i >= 0; i--) head = new TNode{values[i], head};
    int n = 0;
    for (TNode* cur = head; cur; cur = cur->next) n++;
    vector<int> out;
    for (int k = 0; k < n; k++) {
        TNode* cur = head;
        for (int s = 0; s < k; s++) cur = cur->next;
        out.push_back(cur->val);
    }
    return out;
}
