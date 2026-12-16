struct BruteNode2 {
    int val;
    BruteNode2* next;
    BruteNode2(int v, BruteNode2* n) : val(v), next(n) {}
};

vector<int> solve(vector<int>& values, int insertVal) {
    BruteNode2* head = nullptr;
    BruteNode2* tail = nullptr;
    for (int i = (int) values.size() - 1; i >= 0; i--) {
        head = new BruteNode2(values[i], head);
        if (tail == nullptr) tail = head;
    }
    if (tail != nullptr) tail->next = head;
    vector<int> arr;
    if (head != nullptr) {
        arr.push_back(head->val);
        for (BruteNode2* p = head->next; p != head; p = p->next) arr.push_back(p->val);
    }
    arr.push_back(insertVal);
    sort(arr.begin(), arr.end());
    BruteNode2* first = nullptr;
    BruteNode2* last = nullptr;
    for (int i = (int) arr.size() - 1; i >= 0; i--) {
        first = new BruteNode2(arr[i], first);
        if (last == nullptr) last = first;
    }
    last->next = first;
    vector<int> out;
    out.push_back(first->val);
    for (BruteNode2* p = first->next; p != first; p = p->next) out.push_back(p->val);
    return out;
}
