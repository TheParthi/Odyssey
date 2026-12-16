struct Node4 {
    int val;
    Node4* next;
    Node4(int v, Node4* n) : val(v), next(n) {}
};

vector<int> solve(vector<int>& values) {
    Node4* head = nullptr;
    for (int i = (int)values.size() - 1; i >= 0; i--) head = new Node4(values[i], head);
    unordered_map<int, int> count;
    for (Node4* cur = head; cur; cur = cur->next) count[cur->val]++;
    Node4 dummy(0, head);
    Node4* prev = &dummy;
    while (prev->next) {
        if (count[prev->next->val] > 1) prev->next = prev->next->next;
        else prev = prev->next;
    }
    vector<int> out;
    for (Node4* p = dummy.next; p; p = p->next) out.push_back(p->val);
    return out;
}
