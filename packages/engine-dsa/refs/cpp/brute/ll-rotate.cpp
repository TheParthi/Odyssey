struct LNode {
    int val;
    LNode* next;
};

vector<int> solve(vector<int>& values, int k) {
    LNode* head = nullptr;
    for (int i = (int)values.size() - 1; i >= 0; i--) head = new LNode{values[i], head};
    if (head && head->next) {
        int n = 0;
        for (LNode* cur = head; cur; cur = cur->next) n++;
        for (int r = 0; r < k % n; r++) {
            LNode* before = head;
            while (before->next->next) before = before->next;
            LNode* last = before->next;
            before->next = nullptr;
            last->next = head;
            head = last;
        }
    }
    vector<int> out;
    for (LNode* cur = head; cur; cur = cur->next) out.push_back(cur->val);
    return out;
}
