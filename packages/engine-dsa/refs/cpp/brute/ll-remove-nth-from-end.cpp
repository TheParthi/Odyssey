struct LNode {
    int val;
    LNode* next;
};

vector<int> solve(vector<int>& values, int n) {
    LNode* head = nullptr;
    for (int i = (int)values.size() - 1; i >= 0; i--) head = new LNode{values[i], head};
    int len = 0;
    for (LNode* cur = head; cur; cur = cur->next) len++;
    if (n == len) {
        head = head->next;
    } else {
        LNode* cur = head;
        for (int s = 1; s < len - n; s++) cur = cur->next;
        cur->next = cur->next->next;
    }
    vector<int> out;
    for (LNode* cur = head; cur; cur = cur->next) out.push_back(cur->val);
    return out;
}
