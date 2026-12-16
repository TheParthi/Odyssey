struct LNode {
    int val;
    LNode* next;
};

vector<int> solve(vector<int>& values) {
    LNode* head = nullptr;
    for (int i = (int)values.size() - 1; i >= 0; i--) head = new LNode{values[i], head};
    vector<int> arr;
    for (LNode* cur = head; cur; cur = cur->next) arr.push_back(cur->val);
    vector<int> odd, even;
    for (size_t i = 0; i < arr.size(); i++) (i % 2 == 0 ? odd : even).push_back(arr[i]);
    arr = odd;
    arr.insert(arr.end(), even.begin(), even.end());
    head = nullptr;
    for (int i = (int)arr.size() - 1; i >= 0; i--) head = new LNode{arr[i], head};
    vector<int> out;
    for (LNode* cur = head; cur; cur = cur->next) out.push_back(cur->val);
    return out;
}
