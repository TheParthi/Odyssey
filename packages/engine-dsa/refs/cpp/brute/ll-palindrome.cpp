struct LNode {
    int val;
    LNode* next;
};

bool solve(vector<int>& values) {
    LNode* head = nullptr;
    for (int i = (int)values.size() - 1; i >= 0; i--) head = new LNode{values[i], head};
    vector<int> arr;
    for (LNode* cur = head; cur; cur = cur->next) arr.push_back(cur->val);
    for (int i = 0, j = (int)arr.size() - 1; i < j; i++, j--)
        if (arr[i] != arr[j]) return false;
    return true;
}
