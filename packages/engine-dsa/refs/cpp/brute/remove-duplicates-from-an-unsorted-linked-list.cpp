struct BruteNode4 {
    int val;
    BruteNode4* next;
    BruteNode4(int v, BruteNode4* n) : val(v), next(n) {}
};

vector<int> solve(vector<int>& values) {
    BruteNode4* head = nullptr;
    for (int i = (int) values.size() - 1; i >= 0; i--) head = new BruteNode4(values[i], head);
    BruteNode4* dummy = new BruteNode4(0, nullptr);
    BruteNode4* tail = dummy;
    for (BruteNode4* cur = head; cur != nullptr; cur = cur->next) {
        int count = 0;
        for (BruteNode4* scan = head; scan != nullptr; scan = scan->next) {
            if (scan->val == cur->val) count++;
        }
        if (count == 1) {
            tail->next = new BruteNode4(cur->val, nullptr);
            tail = tail->next;
        }
    }
    vector<int> out;
    for (BruteNode4* p = dummy->next; p != nullptr; p = p->next) out.push_back(p->val);
    return out;
}
