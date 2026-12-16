struct Node3 {
    int val;
    Node3* next;
    Node3(int v, Node3* n) : val(v), next(n) {}
};

vector<int> solve(vector<int>& values) {
    Node3* head = nullptr;
    for (int i = (int)values.size() - 1; i >= 0; i--) head = new Node3(values[i], head);
    Node3* dummy = new Node3(0, head);
    Node3* notNine = dummy;
    for (Node3* cur = head; cur; cur = cur->next) if (cur->val != 9) notNine = cur;
    notNine->val += 1;
    for (Node3* cur = notNine->next; cur; cur = cur->next) cur->val = 0;
    Node3* start = dummy->val == 1 ? dummy : head;
    vector<int> out;
    for (Node3* p = start; p; p = p->next) out.push_back(p->val);
    return out;
}
