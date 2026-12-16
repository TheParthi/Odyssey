struct FNode {
    int val;
    FNode* next;
    FNode* child;
};

vector<int> solve(vector<vector<int>>& lists) {
    FNode* head = nullptr;
    for (int r = (int)lists.size() - 1; r >= 0; r--) {
        FNode* top = nullptr;
        for (int i = (int)lists[r].size() - 1; i >= 0; i--) top = new FNode{lists[r][i], nullptr, top};
        top->next = head;
        head = top;
    }
    vector<int> arr;
    for (FNode* col = head; col; col = col->next)
        for (FNode* cur = col; cur; cur = cur->child) arr.push_back(cur->val);
    sort(arr.begin(), arr.end());
    FNode* result = nullptr;
    for (int i = (int)arr.size() - 1; i >= 0; i--) result = new FNode{arr[i], nullptr, result};
    vector<int> out;
    for (FNode* cur = result; cur; cur = cur->child) out.push_back(cur->val);
    return out;
}
