struct LNode {
    int val;
    LNode* next;
};

vector<int> solve(vector<int>& values, int k) {
    LNode* head = nullptr;
    for (int i = (int)values.size() - 1; i >= 0; i--) head = new LNode{values[i], head};
    vector<int> arr;
    for (LNode* cur = head; cur; cur = cur->next) arr.push_back(cur->val);
    for (int s = 0; s + k <= (int)arr.size(); s += k) reverse(arr.begin() + s, arr.begin() + s + k);
    head = nullptr;
    for (int i = (int)arr.size() - 1; i >= 0; i--) head = new LNode{arr[i], head};
    vector<int> out;
    for (LNode* cur = head; cur; cur = cur->next) out.push_back(cur->val);
    return out;
}
