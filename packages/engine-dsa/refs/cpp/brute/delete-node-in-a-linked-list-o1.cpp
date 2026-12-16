struct BruteNode1 {
    int val;
    BruteNode1* next;
    BruteNode1(int v, BruteNode1* n) : val(v), next(n) {}
};

vector<int> solve(vector<int>& values, int pos) {
    BruteNode1* head = nullptr;
    for (int i = (int) values.size() - 1; i >= 0; i--) head = new BruteNode1(values[i], head);
    BruteNode1* node = head;
    for (int k = 0; k < pos; k++) node = node->next;
    BruteNode1* cur = node;
    while (cur->next->next != nullptr) {
        cur->val = cur->next->val;
        cur = cur->next;
    }
    cur->val = cur->next->val;
    cur->next = nullptr;
    vector<int> out;
    for (BruteNode1* p = head; p != nullptr; p = p->next) out.push_back(p->val);
    return out;
}
