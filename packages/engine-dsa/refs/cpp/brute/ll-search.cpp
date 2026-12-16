struct LNode {
    int val;
    LNode* next;
};

bool solve(vector<int>& values, int key) {
    LNode* head = nullptr;
    for (int i = (int)values.size() - 1; i >= 0; i--) head = new LNode{values[i], head};
    vector<int> arr;
    for (LNode* cur = head; cur; cur = cur->next) arr.push_back(cur->val);
    return find(arr.begin(), arr.end(), key) != arr.end();
}
