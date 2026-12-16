struct LNode {
    int val;
    LNode* next;
};

int solve(vector<int>& values) {
    LNode* head = nullptr;
    for (int i = (int)values.size() - 1; i >= 0; i--) head = new LNode{values[i], head};
    vector<int> arr;
    for (LNode* cur = head; cur; cur = cur->next) arr.push_back(cur->val);
    return (int)arr.size();
}
