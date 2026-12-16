struct LNode {
    int val;
    LNode* next;
};

vector<int> solve(vector<int>& values) {
    LNode* head = nullptr;
    for (int i = (int)values.size() - 1; i >= 0; i--) head = new LNode{values[i], head};
    int n = 0;
    for (LNode* cur = head; cur; cur = cur->next) n++;
    LNode* mid = head;
    for (int s = 0; s < n / 2; s++) mid = mid->next;
    vector<int> out;
    for (LNode* cur = mid; cur; cur = cur->next) out.push_back(cur->val);
    return out;
}
