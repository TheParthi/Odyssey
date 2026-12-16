struct LNode {
    int val;
    LNode* next;
};

vector<int> solve(vector<int>& values) {
    LNode* head = nullptr;
    for (int i = (int)values.size() - 1; i >= 0; i--) head = new LNode{values[i], head};
    int count[3] = {0, 0, 0};
    for (LNode* cur = head; cur; cur = cur->next) count[cur->val]++;
    int v = 0;
    for (LNode* cur = head; cur; cur = cur->next) {
        while (count[v] == 0) v++;
        cur->val = v;
        count[v]--;
    }
    vector<int> out;
    for (LNode* cur = head; cur; cur = cur->next) out.push_back(cur->val);
    return out;
}
